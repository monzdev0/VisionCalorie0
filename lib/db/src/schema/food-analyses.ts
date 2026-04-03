import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const foodAnalysesTable = pgTable("food_analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  dishName: text("dish_name").notNull(),
  calories: integer("calories").notNull().default(0),
  protein: real("protein").notNull().default(0),
  carbs: real("carbs").notNull().default(0),
  fat: real("fat").notNull().default(0),
  confidence: text("confidence").notNull().default("baixa"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type FoodAnalysis = typeof foodAnalysesTable.$inferSelect;
