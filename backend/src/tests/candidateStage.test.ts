import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { app } from '../index';

const prisma = new PrismaClient();

describe('PUT /candidates/:id/stage', () => {
  let testCompanyId: number;
  let testInterviewFlowId: number;
  let testPositionId: number;
  let testCandidateId: number;
  let testInterviewStep1Id: number;
  let testInterviewStep2Id: number;
  let testApplicationId: number;
  let testEmployeeId: number;

  beforeAll(async () => {
    // Crear datos de test
    const company = await prisma.company.create({
      data: { name: 'Test Company Stage' },
    });
    testCompanyId = company.id;

    const interviewFlow = await prisma.interviewFlow.create({
      data: { description: 'Test Flow Stage' },
    });
    testInterviewFlowId = interviewFlow.id;

    const interviewType = await prisma.interviewType.create({
      data: { name: 'Test Type Stage', description: 'Test' },
    });

    testInterviewStep1Id = (
      await prisma.interviewStep.create({
        data: {
          interviewFlowId: testInterviewFlowId,
          interviewTypeId: interviewType.id,
          name: 'PHONE_SCREEN',
          orderIndex: 1,
        },
      })
    ).id;

    testInterviewStep2Id = (
      await prisma.interviewStep.create({
        data: {
          interviewFlowId: testInterviewFlowId,
          interviewTypeId: interviewType.id,
          name: 'ONSITE',
          orderIndex: 2,
        },
      })
    ).id;

    const position = await prisma.position.create({
      data: {
        title: 'Test Position Stage',
        description: 'Test',
        location: 'Remote',
        jobDescription: 'Test',
        companyId: testCompanyId,
        interviewFlowId: testInterviewFlowId,
      },
    });
    testPositionId = position.id;

    const candidate = await prisma.candidate.create({
      data: {
        firstName: 'Test',
        lastName: 'Candidate',
        email: 'test.stage@example.com',
      },
    });
    testCandidateId = candidate.id;

    const employee = await prisma.employee.create({
      data: {
        companyId: testCompanyId,
        name: 'Test Employee Stage',
        email: 'employee.stage@test.com',
        role: 'Interviewer',
      },
    });
    testEmployeeId = employee.id;

    testApplicationId = (
      await prisma.application.create({
        data: {
          positionId: testPositionId,
          candidateId: testCandidateId,
          applicationDate: new Date(),
          currentInterviewStep: testInterviewStep1Id,
        },
      })
    ).id;
  });

  afterAll(async () => {
    // Limpiar datos de test
    await prisma.application.delete({ where: { id: testApplicationId } });
    await prisma.candidate.delete({ where: { id: testCandidateId } });
    await prisma.employee.delete({ where: { id: testEmployeeId } });
    await prisma.position.delete({ where: { id: testPositionId } });
    await prisma.interviewStep.deleteMany({
      where: { id: { in: [testInterviewStep1Id, testInterviewStep2Id] } },
    });
    await prisma.interviewFlow.delete({ where: { id: testInterviewFlowId } });
    await prisma.interviewType.deleteMany({});
    await prisma.company.delete({ where: { id: testCompanyId } });
    await prisma.$disconnect();
  });

  it('should update the stage for a candidate', async () => {
    const response = await request(app)
      .put(`/candidates/${testCandidateId}/stage`)
      .send({
        applicationId: testApplicationId,
        current_interview_step: testInterviewStep2Id,
      })
      .expect(200);

    expect(response.body).toHaveProperty('ok', true);
    expect(response.body).toHaveProperty('candidateId', testCandidateId);
    expect(response.body).toHaveProperty('applicationId', testApplicationId);
    expect(response.body).toHaveProperty(
      'current_interview_step',
      testInterviewStep2Id
    );

    // Verificar que se actualizó en la BD
    const updatedApplication = await prisma.application.findUnique({
      where: { id: testApplicationId },
    });
    expect(updatedApplication?.currentInterviewStep).toBe(testInterviewStep2Id);
  });

  it('should return 404 for non-existent candidate', async () => {
    const response = await request(app)
      .put('/candidates/99999/stage')
      .send({
        applicationId: testApplicationId,
        current_interview_step: testInterviewStep2Id,
      })
      .expect(404);

    expect(response.body).toHaveProperty('error', 'Candidate not found');
  });

  it('should return 404 for non-existent application', async () => {
    const response = await request(app)
      .put(`/candidates/${testCandidateId}/stage`)
      .send({
        applicationId: 99999,
        current_interview_step: testInterviewStep2Id,
      })
      .expect(404);

    expect(response.body).toHaveProperty(
      'error',
      'Application not found for this candidate'
    );
  });

  it('should return 404 for non-existent interview step', async () => {
    const response = await request(app)
      .put(`/candidates/${testCandidateId}/stage`)
      .send({
        applicationId: testApplicationId,
        current_interview_step: 99999,
      })
      .expect(404);

    expect(response.body).toHaveProperty('error', 'Interview step not found');
  });

  it('should return 400 for missing applicationId', async () => {
    const response = await request(app)
      .put(`/candidates/${testCandidateId}/stage`)
      .send({
        current_interview_step: testInterviewStep2Id,
      })
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('applicationId');
  });

  it('should return 400 for missing current_interview_step', async () => {
    const response = await request(app)
      .put(`/candidates/${testCandidateId}/stage`)
      .send({
        applicationId: testApplicationId,
      })
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('current_interview_step');
  });

  it('should return 400 for invalid candidate ID format', async () => {
    const response = await request(app)
      .put('/candidates/invalid/stage')
      .send({
        applicationId: testApplicationId,
        current_interview_step: testInterviewStep2Id,
      })
      .expect(400);

    expect(response.body).toHaveProperty('error', 'Invalid candidate ID format');
  });

  it('should return 400 for invalid field types', async () => {
    const response = await request(app)
      .put(`/candidates/${testCandidateId}/stage`)
      .send({
        applicationId: 'invalid',
        current_interview_step: 'invalid',
      })
      .expect(400);

    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('numbers');
  });
});
