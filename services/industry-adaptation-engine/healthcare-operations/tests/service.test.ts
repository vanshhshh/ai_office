import assert from 'node:assert/strict';
import {
  generateFollowUps,
  preAuthQueue,
  scheduleAppointments
} from '../src/service';

async function testAppointmentScheduling(): Promise<void> {
  const appointments = scheduleAppointments(
    [
      {
        patientId: 'p1',
        urgency: 'high',
        specialty: 'cardiology',
        preferredDay: 'Mon'
      },
      {
        patientId: 'p2',
        urgency: 'low',
        specialty: 'cardiology',
        preferredDay: 'Mon'
      }
    ],
    [
      {
        slotId: 'slot-1',
        specialty: 'cardiology',
        day: 'Mon',
        capacity: 1
      }
    ]
  );

  assert.equal(appointments.length, 1);
  assert.equal(appointments[0].patientId, 'p1');
}

async function testFollowUpAndPreAuth(): Promise<void> {
  const appointments = [
    {
      patientId: 'p1',
      slotId: 'slot-1',
      specialty: 'cardiology',
      day: 'Mon',
      followUpRequired: true
    },
    {
      patientId: 'p2',
      slotId: 'slot-2',
      specialty: 'cardiology',
      day: 'Tue',
      followUpRequired: false
    }
  ];

  const followUps = generateFollowUps(appointments);
  assert.equal(followUps.length, 1);

  const queue = preAuthQueue(appointments);
  assert.equal(queue.total, 2);
  assert.equal(queue.highPriority, 1);
}

async function run(): Promise<void> {
  await testAppointmentScheduling();
  await testFollowUpAndPreAuth();
  console.log('healthcare-operations tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
