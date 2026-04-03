import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const workoutPlansTable = pgTable("workout_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  goal: text("goal").notNull(),
  workoutType: text("workout_type").notNull(),
  weight: real("weight").notNull(),
  height: real("height").notNull(),
  age: integer("age").notNull(),
  sex: text("sex").notNull(),
  planData: text("plan_data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type WorkoutPlan = typeof workoutPlansTable.$inferSelect;
