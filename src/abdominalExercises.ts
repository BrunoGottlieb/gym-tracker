import type { Exercise } from './types';

export const machineAbCrunch: Exercise = {
  id: 'machine-ab-crunch', name: 'Abdominal na máquina', image: 69,
  muscle: 'abs', sets: 3, target: '8–12', kind: 'reps', rest: 90,
  instructions: 'Ajuste o banco e o apoio da máquina. Contraia o abdômen para flexionar o tronco e retorne de forma controlada, sem puxar apenas com os braços.',
};
export const abWheelRollout: Exercise = {
  id: 'ab-wheel-rollout', name: 'Abdominal com rodinha', image: 70,
  muscle: 'abs', sets: 3, target: '8–12', kind: 'reps', rest: 90,
  instructions: 'Ajoelhado, segure a rodinha com as duas mãos. Role para a frente mantendo o abdômen contraído e retorne com controle. Use uma amplitude que consiga manter sem arquear a lombar.',
};
