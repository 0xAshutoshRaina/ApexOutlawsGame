import { FINISH, fleet } from '../src/config.js';
import { steerCar, trafficContact, trafficLane } from '../src/race/traffic.js';

// A single rolling pool tied to the leader would make traffic disappear for trailing riders.
// Repeat four models per direction, always farther apart than the 420 m client window.
export function createTraffic(course, level, random, seconds) {
  const cars = [];
  for (const direction of [-1, 1]) {
    const speed = direction < 0 ? -78 : 60;
    const end = FINISH + (direction < 0 ? (seconds * -speed) / 3.6 : 0);
    let s = direction < 0 ? 230 : 152;
    for (let i = 0; s < end; i++) {
      const slot = (direction < 0 ? 4 : 0) + (i % 4);
      const lane = trafficLane(direction, random);
      cars.push({ slot, lane, x: lane, s, speed, truck: fleet[slot][0] === 'freight' });
      s += Math.max(110, (154 + 150 * random()) / (course.traffic * level.traffic));
    }
  }
  return cars;
}

export function moveTraffic(cars, seats, dt) {
  for (const car of cars) {
    car.s += (car.speed * dt) / 3.6;
    if (car.s < -40 || car.s > FINISH + 380) continue;
    const fallen = seats.find(({ player: p }) => p.crash && Math.abs(p.s - car.s) < 28);
    steerCar(car, dt, fallen?.player);
    for (const seat of seats) trafficContact(car, seat);
  }
}
