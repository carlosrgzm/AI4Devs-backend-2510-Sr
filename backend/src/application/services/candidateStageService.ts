import { PrismaClient } from '@prisma/client';

export interface UpdateStageRequest {
  applicationId: number;
  current_interview_step: number;
}

export interface UpdateStageResponse {
  ok: boolean;
  candidateId: number;
  applicationId: number;
  current_interview_step: number;
}

/**
 * Actualiza la fase actual del proceso de entrevista para un candidato
 * @param prisma Instancia de PrismaClient
 * @param candidateId ID del candidato
 * @param body Datos de actualización (applicationId y current_interview_step)
 * @returns Resultado de la actualización
 */
export async function updateCandidateStage(
  prisma: PrismaClient,
  candidateId: number,
  body: UpdateStageRequest
): Promise<UpdateStageResponse> {
  // Verificar que el candidato existe
  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
  });

  if (!candidate) {
    throw new Error('Candidate not found');
  }

  // Verificar que la aplicación existe y pertenece al candidato
  const application = await prisma.application.findFirst({
    where: {
      id: body.applicationId,
      candidateId: candidateId,
    },
  });

  if (!application) {
    throw new Error('Application not found for this candidate');
  }

  // Verificar que el InterviewStep existe
  const interviewStep = await prisma.interviewStep.findUnique({
    where: { id: body.current_interview_step },
  });

  if (!interviewStep) {
    throw new Error('Interview step not found');
  }

  // Actualizar la aplicación
  const updatedApplication = await prisma.application.update({
    where: { id: body.applicationId },
    data: {
      currentInterviewStep: body.current_interview_step,
    },
  });

  return {
    ok: true,
    candidateId,
    applicationId: updatedApplication.id,
    current_interview_step: updatedApplication.currentInterviewStep,
  };
}
