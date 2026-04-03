import { Router, type IRouter } from "express";
import { openai } from "../lib/openai.js";
import { db, workoutPlansTable } from "@workspace/db";
import { optionalAuth } from "../middlewares/auth-middleware.js";

const router: IRouter = Router();

router.post("/fitness/workout", optionalAuth, async (req, res) => {
  const { weight, height, age, sex, goal, workoutType } = req.body;

  if (!weight || !height || !age || !sex || !goal || !workoutType) {
    res.status(400).json({ error: "Campos obrigatórios faltando", code: "MISSING_FIELDS" });
    return;
  }

  const bmi = weight / Math.pow(height / 100, 2);
  const bmiCategory =
    bmi < 18.5 ? "Abaixo do peso" :
    bmi < 25 ? "Normal" :
    bmi < 30 ? "Sobrepeso" : "Obesidade";

  const goalLabel =
    goal === "lose_weight" ? "perda de peso" :
    goal === "gain_muscle" ? "ganho de massa muscular" : "definição muscular";

  const typeLabel = workoutType === "calisthenics"
    ? "calistenia (sem equipamentos, apenas peso do corpo)"
    : "musculação em academia";

  const sexLabel = sex === "male" ? "masculino" : "feminino";

  const prompt = `Você é um personal trainer e nutricionista experiente. Crie um plano de treino semanal COMPLETO e recomendações alimentares personalizadas.

Perfil do usuário:
- Peso: ${weight}kg | Altura: ${height}cm | Idade: ${age} anos | Sexo: ${sexLabel}
- IMC: ${bmi.toFixed(1)} (${bmiCategory})
- Objetivo: ${goalLabel}
- Tipo de treino: ${typeLabel}

Retorne SOMENTE um JSON válido com esta estrutura exata:
{
  "tipo_treino": "Calistenia" ou "Musculação",
  "frequencia_semanal": "ex: 4x por semana",
  "objetivo": "descrição motivacional do objetivo em 1-2 frases",
  "imc": ${bmi.toFixed(1)},
  "categoria_imc": "${bmiCategory}",
  "treino": [
    {
      "dia": "Segunda-feira",
      "foco": "Peito e Tríceps",
      "exercicios": [
        { "nome": "nome do exercício", "series": "4", "repeticoes": "12-15", "descanso": "60s" }
      ]
    }
  ],
  "alimentacao": {
    "calorias_diarias": "ex: 2200 kcal/dia",
    "dica": "dica personalizada de alimentação para o objetivo",
    "refeicoes": [
      { "nome": "Café da manhã", "sugestoes": ["Omelete com 3 ovos", "Aveia com banana"] },
      { "nome": "Almoço", "sugestoes": ["Frango grelhado com arroz integral", "Salada verde"] },
      { "nome": "Lanche da tarde", "sugestoes": ["Whey protein", "Castanhas"] },
      { "nome": "Jantar", "sugestoes": ["Peixe assado", "Legumes no vapor"] }
    ],
    "alimentos_evitar": ["Açúcar refinado", "Frituras", "Refrigerantes"]
  }
}

IMPORTANTE: Crie um treino realista com 4-5 dias de treino e 2-3 dias de descanso. Retorne APENAS o JSON, sem markdown nem explicações.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: "Você é um personal trainer e nutricionista. Responda APENAS com JSON válido." },
        { role: "user", content: prompt },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned);

    if (req.user) {
      await db.insert(workoutPlansTable).values({
        userId: req.user.userId,
        goal,
        workoutType,
        weight: parseFloat(weight),
        height: parseFloat(height),
        age: parseInt(age),
        sex,
        planData: JSON.stringify(parsed),
      });
    }

    res.json(parsed);
  } catch {
    res.status(500).json({ error: "Erro ao gerar plano de treino", code: "AI_ERROR" });
  }
});

export default router;
