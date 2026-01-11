import { Request, Response } from 'express';
import {
  updateCandidateStage,
  UpdateStageRequest,
} from '../../application/services/candidateStageService';

export const updateCandidateStageController = async (
  req: Request,
  res: Response
) => {
  try {
    const candidateId = parseInt(req.params.id);
    if (isNaN(candidateId)) {
      return res.status(400).json({ error: 'Invalid candidate ID format' });
    }

    // Validar body
    const body = req.body as UpdateStageRequest;
    if (!body.applicationId || !body.current_interview_step) {
      return res.status(400).json({
        error:
          'Missing required fields: applicationId and current_interview_step are required',
      });
    }

    if (
      typeof body.applicationId !== 'number' ||
      typeof body.current_interview_step !== 'number'
    ) {
      return res.status(400).json({
        error:
          'Invalid field types: applicationId and current_interview_step must be numbers',
      });
    }

    const result = await updateCandidateStage(req.prisma, candidateId, body);
    res.json(result);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Candidate not found') {
        return res.status(404).json({ error: error.message });
      }
      if (
        error.message === 'Application not found for this candidate' ||
        error.message === 'Interview step not found'
      ) {
        return res.status(404).json({ error: error.message });
      }
      return res.status(500).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
