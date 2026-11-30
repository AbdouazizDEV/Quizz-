import type { QuizPlayMeta, QuizPlayPayload, QuizPlayQuestion } from '@app-types/quizPlay.types';
import { normalizeQuestionDifficulty } from '@domain/quiz/difficultyPoints';
import { apiClient } from '@services/api/apiClient';
import { parseQuestionOptions } from '@services/quiz/play/parseQuestionOptions';

export type ExpressCount = 5 | 10;

export type ExpressStatus = {
  premium: boolean;
  limit: number;
  used: number;
  remaining: number;
};

type ExpressStartResponse = {
  kind: 'express';
  count: number;
  quiz: {
    id: string;
    title: string;
    thumbnail_url?: string | null;
    points_per_question?: number | null;
    completion_bonus?: number | null;
    difficulty_level?: string | null;
  };
  questions: Array<{
    id: string;
    quiz_id: string;
    question_text: string;
    options: unknown;
    correct_option_id: string;
    explanation: string | null;
    order_index: number;
    difficulty?: string | null;
    difficulty_label?: string | null;
  }>;
};

export async function fetchExpressStatus(): Promise<ExpressStatus> {
  const { data } = await apiClient.get<ExpressStatus>('/progression/express');
  return data;
}

export async function startExpressSession(count: ExpressCount): Promise<QuizPlayPayload> {
  const { data } = await apiClient.post<ExpressStartResponse>('/progression/express/start', { count });
  if (!data?.quiz || !Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error('Session Express introuvable.');
  }

  const meta: QuizPlayMeta = {
    id: data.quiz.id,
    title: data.quiz.title,
    thumbnailUrl: data.quiz.thumbnail_url ?? null,
    pointsPerQuestion: data.quiz.points_per_question ?? 1,
    completionBonus: data.quiz.completion_bonus ?? 0,
    difficultyLevel: data.quiz.difficulty_level ?? null,
  };

  const questions: QuizPlayQuestion[] = data.questions.map((row) => ({
    id: row.id,
    quizId: row.quiz_id,
    questionText: row.question_text,
    options: parseQuestionOptions(row.options),
    correctOptionId: row.correct_option_id,
    explanation: row.explanation,
    orderIndex: row.order_index,
    difficulty: normalizeQuestionDifficulty(row.difficulty ?? row.difficulty_label),
    imageUrl: null,
  }));

  return { quiz: meta, questions };
}
