import { PrismaClient } from '@prisma/client';

export interface CandidateWithStage {
  candidateId: number;
  full_name: string;
  current_interview_step: string;
  average_score: number | null;
}

export interface PositionCandidatesResponse {
  positionId: number;
  candidates: CandidateWithStage[];
}

/**
 * Obtiene todos los candidatos en proceso para una posición
 * @param prisma Instancia de PrismaClient
 * @param positionId ID de la posición
 * @returns Lista de candidatos con su fase actual y score promedio
 */
export async function getPositionCandidates(
  prisma: PrismaClient,
  positionId: number
): Promise<PositionCandidatesResponse> {
  // Verificar que la posición existe
  const position = await prisma.position.findUnique({
    where: { id: positionId },
  });

  if (!position) {
    throw new Error('Position not found');
  }

  // Obtener todas las applications para esta posición con sus relaciones
  const applications = await prisma.application.findMany({
    where: { positionId },
    include: {
      candidate: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      interviewStep: {
        select: {
          id: true,
          name: true,
        },
      },
      interviews: {
        select: {
          score: true,
        },
      },
    },
  });

  // Calcular average_score para cada candidato
  const candidates: CandidateWithStage[] = applications.map((app) => {
    const scores = app.interviews
      .map((interview) => interview.score)
      .filter((score): score is number => score !== null);

    const average_score =
      scores.length > 0
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length
        : null;

    return {
      candidateId: app.candidate.id,
      full_name: `${app.candidate.firstName} ${app.candidate.lastName}`.trim(),
      current_interview_step: app.interviewStep.name,
      average_score,
    };
  });

  return {
    positionId,
    candidates,
  };
}
