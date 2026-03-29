import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

function calculateBMI(weight: number, height: number): number {
  const heightM = height / 100;
  return weight / (heightM * heightM);
}

function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return "Abaixo do peso";
  if (bmi < 25) return "Peso normal";
  if (bmi < 30) return "Sobrepeso";
  if (bmi < 35) return "Obesidade grau I";
  if (bmi < 40) return "Obesidade grau II";
  return "Obesidade grau III";
}

function calculateTDEE(weight: number, height: number, age: number, sex: string): number {
  let bmr: number;
  if (sex === "male") {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }
  return Math.round(bmr * 1.55);
}

function getRecommendedCalories(tdee: number, goal: string): number {
  if (goal === "lose_weight") return Math.round(tdee - 500);
  if (goal === "gain_muscle") return Math.round(tdee + 300);
  return tdee;
}

const goalNames: Record<string, string> = {
  lose_weight: "Emagrecer",
  gain_muscle: "Ganhar massa muscular",
  define: "Definir",
};

router.post("/fitness/calculate", async (req, res) => {
  const { weight, height, age, sex, goal } = req.body;

  if (!weight || !height || !age || !sex || !goal) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }

  const bmi = calculateBMI(weight, height);
  const bmiCategory = getBMICategory(bmi);
  const tdee = calculateTDEE(weight, height, age, sex);
  const recommendedCalories = getRecommendedCalories(tdee, goal);

  res.json({
    bmi: parseFloat(bmi.toFixed(1)),
    bmiCategory,
    tdee,
    recommendedCalories,
    goal: goalNames[goal] ?? goal,
  });
});

router.post("/fitness/workout", async (req, res) => {
  const { weight, height, age, sex, goal, workoutType } = req.body;

  if (!weight || !height || !age || !sex || !goal || !workoutType) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }

  const goalName = goalNames[goal] ?? goal;
  const sexName = sex === "male" ? "masculino" : "feminino";
  const typeName = workoutType === "calisthenics" ? "Calistenia" : "Academia";

  const prompt = `Crie um plano de treino personalizado para:
- Peso: ${weight}kg, Altura: ${height}cm, Idade: ${age} anos
- Sexo: ${sexName}
- Objetivo: ${goalName}
- Tipo de treino: ${typeName}

Retorne APENAS um JSON válido com este formato exato:
{
  "tipo_treino": "",
  "frequencia_semanal": "",
  "objetivo": "",
  "treino": [
    {
      "dia": "",
      "foco": "",
      "exercicios": [
        {
          "nome": "",
          "series": "",
          "repeticoes": ""
        }
      ]
    }
  ]
}

Adapte conforme o objetivo, sexo e nível básico de segurança e progressão. Não inclua markdown ou explicações. Apenas o JSON.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0]?.message?.content ?? "{}";

  let parsed;
  try {
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    res.status(500).json({ error: "Failed to parse workout plan" });
    return;
  }

  res.json(parsed);
});

export default router;
