require('dotenv').config();
const mongoose = require('mongoose');
const User    = require('./models/User');
const Vehicle = require('./models/Vehicle');
const Barrier = require('./models/Barrier');

const WORKERS = [
  ['Кирил','Крумов'],['Пламен','Цеков'],['Витан','Витанов'],['Илиян','Владимиров'],
  ['Цветозар','Енчев'],['Деян','Христов'],['Антон','Таранджийски'],['Петър','Викторов'],
  ['Венцислав','Гергов'],['Петър','Христев'],['Станимир','Цачев'],['Николай','Беличев'],
  ['Огнян','Велинов'],['Георги','Таков'],['Венцислав','Любенов'],['Ангел','Манавски'],
  ['Ивайло','Найденов'],['Траян','Митрев'],['Виктор','Георгиев'],['Янко','Янков'],
  ['Любомир','Здравков'],['Юлиан','Веселинов'],['Ивайло','Йорданов'],['Росен','Пашов'],
  ['Петър','Захариев'],['Денислав','Светославов'],['Георги','Илков'],['Марти','Димитров'],
  ['Васко','Григоров'],['Денислав','Енчев'],['Йордан','Михайлов'],['Петър','Михайлов'],
  ['Петър','Стоянов'],
];

const DISPATCHERS = [
  { fname:'Сергей',   lname:'Ставриев',  username:'sergey.s' },
  { fname:'Владимир', lname:'Коцев',     username:'vladimir.k' },
  { fname:'Ивайло',   lname:'Видинов',   username:'ivaylo.v' },
  { fname:'Георги',   lname:'Стоилов',   username:'georgi.st' },
  { fname:'Красимир', lname:'Пиронков',  username:'krasimir.p' },
];

const VEHICLES = [
  'Тойота 03','Тойота 33','Нисан Навара','Форд Рейнджър',
  'Оранжев Форд','Вишка','Стара вишка','Рено Трафик',
  'Рено Мастър','Опел Самосвал','Бус Опел',
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/opsdesk');
  console.log('Connected');

  // Clear
  await Promise.all([User.deleteMany(), Vehicle.deleteMany(), Barrier.deleteMany()]);

  // Admin
  await new User({ username:'admin', password:'admin123', fname:'Администратор', lname:'', role:'admin' }).save();

  // Dispatchers
  for (const d of DISPATCHERS)
    await new User({ ...d, password:'pass123', role:'dispatcher' }).save();

  // Workers
  let i = 1;
  for (const [fname, lname] of WORKERS) {
    const username = `worker${String(i).padStart(2,'0')}`;
    await new User({ username, password:'worker123', fname, lname, role:'worker' }).save();
    i++;
  }

  // Vehicles
  for (const name of VEHICLES)
    await new Vehicle({ name }).save();

  // Barriers
  for (const type of ['white','yellow','grey'])
    await new Barrier({ type, total:40, deployed:0 }).save();

  console.log('Seed complete ✓');
  await mongoose.disconnect();
}

seed().catch(e => { console.error(e); process.exit(1); });
