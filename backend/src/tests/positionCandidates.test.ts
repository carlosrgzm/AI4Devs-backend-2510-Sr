import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { app } from '../index';

const prisma = new PrismaClient();

describe('GET /positions/:id/candidates', () => {
  let testCompanyId: number;
  let testInterviewFlowId: number;
  let testPositionId: number;
  let testCandidate1Id: number;
  let testCandidate2Id: number;
  let testInterviewStep1Id: number;
  let testInterviewStep2Id: number;
  let testApplication1Id: number;
  let testApplication2Id: number;
  let testEmployeeId: number;

  beforeAll(async () => {
    // Crear datos de test
    const company = await prisma.company.create({
      data: { name: 'Test Company' },
    });
    testCompanyId = company.id;

    const interviewFlow = await prisma.interviewFlow.create({
      data: { description: 'Test Flow' },
    });
    testInterviewFlowId = interviewFlow.id;

    const interviewType = await prisma.interviewType.create({
      data: { name: 'Test Type', description: 'Test' },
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
        title: 'Test Position',
        description: 'Test',
        location: 'Remote',
        jobDescription: 'Test',
        companyId: testCompanyId,
        interviewFlowId: testInterviewFlowId,
      },
    });
    testPositionId = position.id;

    const candidate1 = await prisma.candidate.create({
      data: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.test@example.com',
      },
    });
    testCandidate1Id = candidate1.id;

    const candidate2 = await prisma.candidate.create({
      data: {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.test@example.com',
      },
    });
    testCandidate2Id = candidate2.id;

    const employee = await prisma.employee.create({
      data: {
        companyId: testCompanyId,
        name: 'Test Employee',
        email: 'employee@test.com',
        role: 'Interviewer',
      },
    });
    testEmployeeId = employee.id;

    testApplication1Id = (
      await prisma.application.create({
        data: {
          positionId: testPositionId,
          candidateId: testCandidate1Id,
          applicationDate: new Date(),
          currentInterviewStep: testInterviewStep1Id,
        },
      })
    ).id;

    testApplication2Id = (
      await prisma.application.create({
        data: {
          positionId: testPositionId,
          candidateId: testCandidate2Id,
          applicationDate: new Date(),
          currentInterviewStep: testInterviewStep2Id,
        },
      })
    ).id;

    // Crear interviews con scores para candidate1
    await prisma.interview.createMany({
      data: [
        {
          applicationId: testApplication1Id,
          interviewStepId: testInterviewStep1Id,
          employeeId: testEmployeeId,
          interviewDate: new Date(),
          score: 4,
        },
        {
          applicationId: testApplication1Id,
          interviewStepId: testInterviewStep1Id,
          employeeId: testEmployeeId,
          interviewDate: new Date(),
          score: 5,
        },
      ],
    });
  });

  afterAll(async () => {
    // Limpiar datos de test
    await prisma.interview.deleteMany({
      where: { applicationId: { in: [testApplication1Id, testApplication2Id] } },
    });
    await prisma.application.deleteMany({
      where: { id: { in: [testApplication1Id, testApplication2Id] } },
    });
    await prisma.candidate.deleteMany({
      where: { id: { in: [testCandidate1Id, testCandidate2Id] } },
    });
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

  it('should return candidates for a position', async () => {
    const response = await request(app)
      .get(`/positions/${testPositionId}/candidates`)
      .expect(200);

    expect(response.body).toHaveProperty('positionId', testPositionId);
    expect(response.body).toHaveProperty('candidates');
    expect(Array.isArray(response.body.candidates)).toBe(true);
    expect(response.body.candidates.length).toBeGreaterThanOrEqual(2);
  });

  it('should include full_name for each candidate', async () => {
    const response = await request(app)
      .get(`/positions/${testPositionId}/candidates`)
      .expect(200);

    const candidate1 = response.body.candidates.find(
      (c: any) => c.candidateId === testCandidate1Id
    );
    expect(candidate1).toBeDefined();
    expect(candidate1.full_name).toBe('John Doe');
  });

  it('should include current_interview_step for each candidate', async () => {
    const response = await request(app)
      .get(`/positions/${testPositionId}/candidates`)
      .expect(200);

    const candidate1 = response.body.candidates.find(
      (c: any) => c.candidateId === testCandidate1Id
    );
    expect(candidate1.current_interview_step).toBe('PHONE_SCREEN');
  });

  it('should calculate average_score correctly for candidates with interviews', async () => {
    const response = await request(app)
      .get(`/positions/${testPositionId}/candidates`)
      .expect(200);

    const candidate1 = response.body.candidates.find(
      (c: any) => c.candidateId === testCandidate1Id
    );
    // Average of 4 and 5 = 4.5
    expect(candidate1.average_score).toBe(4.5);
  });

  it('should return null for average_score when candidate has no interviews', async () => {
    const response = await request(app)
      .get(`/positions/${testPositionId}/candidates`)
      .expect(200);

    const candidate2 = response.body.candidates.find(
      (c: any) => c.candidateId === testCandidate2Id
    );
    expect(candidate2.average_score).toBeNull();
  });

  it('should return 404 for non-existent position', async () => {
    const response = await request(app)
      .get('/positions/99999/candidates')
      .expect(404);

    expect(response.body).toHaveProperty('error', 'Position not found');
  });

  it('should return 400 for invalid position ID', async () => {
    const response = await request(app)
      .get('/positions/invalid/candidates')
      .expect(400);

    expect(response.body).toHaveProperty('error', 'Invalid position ID format');
  });
});
