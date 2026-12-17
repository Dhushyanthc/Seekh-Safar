// Port of the prototype's useDish(): one fixed story skeleton (stops, rules, paths) that a dish profile fills
// with words and base numbers. Pure function, no React.
import { inr } from './format';
import { comm, costBar, money, off } from './money';
import type {
  BillLine,
  DemoIdea,
  DishProfile,
  Films,
  Pair,
  PathKey,
  PathOption,
  Scene,
  Stop,
  Story,
} from './types';

export const VIDEO_ID = 'ghar-se-food-business';
export const VIDEO_VERSION = 3;
export const storyKey = (dishId: string): string => `${VIDEO_ID}@v${VIDEO_VERSION}/${dishId}`;

/** Appended to every "wrong path" line: the three choices Aman offers. */
export const ASK_AFTER = ' Chaho toh video ka woh hissa dekho, doosra raasta chuno, ya yahin khatam karo.';
export const ASK_AFTER_HI = ' चाहो तो वीडियो का वो हिस्सा देखो, दूसरा रास्ता चुनो, या यहीं खत्म करो।';

const RED = '#D93A2B';
const GREEN = '#12A160';
const INK = '#2A0E55';

// Demo "apna idea" phrases for the seed dishes (phrase chips in demo mode). Other dishes get a derived pair.
const DEMO_IDEA1: Record<string, [string, string, string, number]> = {
  biryani: ['20 plate karke padosiyon se review lete hain', '20', '20', 150],
  snacks: ['50 samose karke padosiyon se review lete hain', '50', '50', 500],
  mithai: ['8–10 dabbe karke padosiyon se review lete hain', '8–10', '8 से 10', 80],
  dosa: ['25 dosa karke padosiyon se review lete hain', '25', '25', 200],
};

function demoIdeas(d: DishProfile): Story['ideas'] {
  const u = d.p1_unit[0];
  const seed = DEMO_IDEA1[d.id];
  const qty = seed ? seed[1] : String(Math.max(5, Math.round((parseInt(d.v.a1, 10) || 10) * 1.5)));
  const qtyHi = seed ? seed[2] : qty;
  const n = seed ? seed[3] : Math.round(((parseInt(d.v.b1, 10) || 100) * 1.5) / 10) * 10;
  const said = seed ? seed[0] : `${qty} ${u} karke padosiyon se review lete hain`;
  const p1: DemoIdea[] = [
    { said, maps: 0, qty, qtyHi, short: `${qty} ${u} + padosiyon ka review` },
    {
      said: `Seedha ${n} ${u} banake Zomato pe daal dete hain`,
      maps: 1,
      n,
      short: `Seedha ${n} ${u}, Zomato pe`,
    },
  ];
  const gap = d.P - d.S;
  const p3: DemoIdea[] = [
    {
      said: `₹${gap} toh bach raha hai, aur orders laayenge`,
      maps: 0,
      short: `₹${gap} bach raha hai, aur orders`,
    },
    {
      said: 'Pehle commission, packing sab jodke daam rakhenge',
      maps: 1,
      short: 'Pehle commission, packing jodke daam',
    },
  ];
  return { p1, p3 };
}

function billLines(rows: [string, string][], lastCol: string): BillLine[] {
  return rows.map(([t, v], i) => {
    const last = i === 6;
    return {
      t,
      v,
      fw: last ? 800 : 500,
      col: last ? lastCol : '#2A2730',
      top: last ? '4px' : '0px',
      bt: last ? '1.5px' : '0px',
    };
  });
}

const scene = (p: Pair, bg: string, props: Scene['props']): Scene => ({ sub: p[0], hi: p[1], bg, props });

export function buildStory(d: DishProfile): Story {
  const m = money(d);
  const { A, B, C, qC, thought, Am, Bm, Cm } = m;
  const gap = d.P - d.S;
  const u = d.unit;
  const uH = d.unitHi;

  const rows = (price: number, pack: number, offer: number, left: number): [string, string][] => [
    [d.itemShort, '₹' + price],
    ['Saman', '−' + d.S],
    ['Commission', '−' + comm(price)],
    ['Packing', '−' + pack],
    ['Offer', offer ? '−' + offer : '0'],
    ['Gas', '−8'],
    ['Asli bachat', '₹' + left],
  ];
  const rowsA = rows(d.P, 15, off(d.P), A);
  const rowsB = rows(d.P, 10, 0, B);
  const rowsC = rows(d.Pc, 15, off(d.Pc), C);

  const opt1 = (key: PathKey, i: number, ok: boolean): PathOption => {
    const o = d.o1[i] ?? [];
    const x: PathOption = {
      key,
      label: o[0] ?? '',
      ok,
      short: o[1] ?? '',
      said: o[2] ?? '',
      res: o[3] ?? '',
    };
    if (!ok) {
      x.after = (o[4] ?? '') + ASK_AFTER;
      x.afterHi = (o[5] ?? '') + ASK_AFTER_HI;
    }
    return x;
  };

  const lower = d.name.toLowerCase();
  const stops: Stop[] = [
    {
      id: 'p1',
      kind: 'decision',
      rule: 'small',
      tag: 'PADAAV 1 · DIN 1',
      title: 'Pehla din',
      line: 'Kal se ' + lower + ' ka kaam shuru — pehla faisla.',
      clip: [35000, 54000],
      clipLabel: '0:35 – 0:54',
      ask: 'Kal se ' + lower + ' shuru kar rahe ho. Pehle din kya karoge?',
      askHi: 'कल से ' + d.hi + ' शुरू कर रहे हो। पहले दिन क्या करोगे?',
      right: 'Sahi raasta! Chhota shuru kiya, asli customer mile.',
      rightHi: 'सही रास्ता! छोटा शुरू किया, असली कस्टमर मिले।',
      rightAfter: 'Ab sahi raasta mila! Thoda banao, pehle chakhao.',
      rightAfterHi: 'अब सही रास्ता मिला! थोड़ा बनाओ, पहले चखाओ।',
      opts: [opt1('A', 0, true), opt1('B', 1, false), opt1('C', 2, false)],
    },
    {
      id: 'p2',
      kind: 'info',
      rule: 'signature',
      tag: 'PADAAV 2 · HAFTA 1',
      title: 'Menu chhota, naam bada',
      line: d.sig + ' — log usi se yaad rakhenge.',
      say: 'Hafta 1: menu chhota rakho — ' + d.sig + '. Log aapko usi se yaad rakhenge.',
      sayHi: 'पहला हफ़्ता: मेन्यू छोटा रखो, ' + d.sigHi + '। लोग आपको उसी से याद रखेंगे।',
    },
    {
      id: 'p3',
      kind: 'decision',
      rule: 'cost',
      tag: 'PADAAV 3 · MAHINA 1',
      title: 'Pehla hisaab',
      line: 'App pe ' + d.item + ' ₹' + d.P + ', saman ₹' + d.S + '.',
      clip: [102000, 114000],
      clipLabel: '1:42 – 1:54',
      ask: 'App pe ' + d.item + ' ₹' + d.P + ' ' + d.sells + ', saman ₹' + d.S + ' ka. Aap kya karoge?',
      askHi:
        'ऐप पे ' + d.itemHi + ' ' + d.P + ' रुपये ' + d.sellsHi + ', सामान ' + d.S + ' रुपये का। आप क्या करोगे?',
      right: 'Bilkul! Pehle hisaab, phir price — ab har ' + u + ' ₹' + B + '.',
      rightHi: 'बिल्कुल! पहले हिसाब, फिर प्राइस — अब हर ' + uH + ' ' + B + ' रुपये।',
      rightAfter: 'Ab pakka! Commission, packing, offer, gas — sab jod ke hi munafa.',
      rightAfterHi: 'अब पक्का! कमीशन, पैकिंग, ऑफ़र, गैस — सब जोड़ के ही मुनाफ़ा।',
      opts: [
        {
          key: 'A',
          label: '₹' + gap + ' bach raha hai — aur orders lao',
          ok: false,
          short: '₹' + gap + ' bach raha hai',
          said: '₹' + gap + ' toh bach hi raha hai',
          res: 'Socha ₹' + inr(thought) + '… haath mein aaye ₹' + inr(Am) + '.',
          bar: costBar(d.P, d.S, off(d.P)),
          note: 'Socha ₹' + gap + ' · asli ₹' + A + ' har ' + u,
          after: 'Socha tha ₹' + inr(thought) + ', haath aaye sirf ₹' + inr(Am) + '.' + ASK_AFTER,
          afterHi: 'सोचा था ' + thought + ' रुपये, हाथ आए सिर्फ़ ' + Am + ' रुपये।' + ASK_AFTER_HI,
        },
        {
          key: 'B',
          label: 'Pehle saare kharche jodo, phir price tay karo',
          ok: true,
          short: 'Pehle saare kharche jodo',
          said: 'Pehle saara kharcha jodunga',
          res: 'Hisaab ke baad ₹' + B + ' har ' + u + ' — mahine ke ₹' + inr(Bm) + '.',
          bar: costBar(d.P, d.S, 0, 10),
          note: 'Offer band, sasta packing · ₹' + B + ' har ' + u,
        },
        {
          key: 'C',
          label: '₹' + d.Pc + ' kar do, zyada bikega',
          ok: false,
          short: '₹' + d.Pc + ' kar do',
          said: 'Daam kam kar dunga',
          res: 'Har ' + u + ' ₹' + C + ' — mahine ka munafa ₹' + inr(Cm) + '.',
          bar: costBar(d.Pc, d.S, off(d.Pc)),
          note: '₹' + d.Pc + ' pe asli bachat sirf ₹' + C,
          after: 'Mehnat zyada, munafa sirf ₹' + C + ' ' + u + '.' + ASK_AFTER,
          afterHi: 'मेहनत ज़्यादा, मुनाफ़ा सिर्फ़ ' + C + ' रुपये प्रति ' + uH + '।' + ASK_AFTER_HI,
        },
      ],
    },
    {
      id: 'p4',
      kind: 'info',
      rule: 'channel',
      tag: 'PADAAV 4 · MAHINA 2',
      title: 'Apne customer, apna channel',
      line: 'Regulars se WhatsApp pe seedha order — commission bachega.',
      say: 'Mahina 2: regular customers se WhatsApp pe seedha order lo — har order pe commission bachega.',
      sayHi: 'दूसरा महीना: रेगुलर कस्टमर से व्हाट्सऐप पे सीधा ऑर्डर लो — हर ऑर्डर पे कमीशन बचेगा।',
    },
    {
      id: 'p5',
      kind: 'info',
      rule: null,
      tag: 'ZAROORI',
      title: 'FSSAI registration',
      line: 'Basic registration online — ₹100 saal ka.',
      say: 'Ek zaroori baat: FSSAI basic registration — online hota hai, ₹100 saal ka.',
      sayHi: 'एक ज़रूरी बात: FSSAI बेसिक रजिस्ट्रेशन ऑनलाइन होता है, सौ रुपये साल का।',
    },
    {
      id: 'fin',
      kind: 'finish',
      tag: 'FINISH',
      title: 'Safar poora!',
      line: 'Aaj ka kaam: 10 logon ko ' + d.sampleOf + ' free sample.',
      say: 'Safar poora! Aaj ka kaam bas ek: 10 logon ko ' + d.sampleOf + ' free sample.',
      sayHi: 'सफ़र पूरा! आज का काम बस एक: दस लोगों को ' + d.sampleHi + ' फ्री सैंपल।',
    },
  ];

  const v = d.v;
  const fA = (i: number): Pair => d.fA[i] ?? ['', ''];
  const fB = (i: number): Pair => d.fB[i] ?? ['', ''];
  const fC = (i: number): Pair => d.fC[i] ?? ['', ''];
  const films: Films = {
    p1A: [
      scene(fA(0), '#FFF1E0', [
        { t: 'pot', x: 34, y: 98, s: 1.25 },
        { t: 'boxes', x: 192, y: 150, s: 1.2 },
        { t: 'big', x: 200, y: 40, a: v.a1, b: v.a1b, col: INK },
      ]),
      scene(fA(1), '#EAF6EE', [
        { t: 'tiffin', x: 44, y: 96, s: 1.3 },
        { t: 'people', x: 146, y: 128, s: 1.25 },
        { t: 'think', x: 150, y: 22, a: 'Chakh ke batana!' },
      ]),
      scene(fA(2), '#EEF3FF', [
        { t: 'phone', x: 30, y: 44, a: 'WHATSAPP', b: v.msgs, c: 'aaj raat', col: GREEN },
        { t: 'chat', x: 150, y: 76, a: v.chat[0], b: v.chat[1] },
      ]),
      scene(fA(3), '#E3F5EC', [
        { t: 'cal', x: 40, y: 64, a: 'HAFTA 1', b: v.rep, c: 'dobara aaye' },
        { t: 'up', x: 200, y: 26 },
        { t: 'people', x: 160, y: 128, s: 1.2 },
      ]),
    ],
    p1B: [
      scene(fB(0), '#FFF1E0', [
        { t: 'pile', x: 30, y: 84, s: 1.2 },
        { t: 'big', x: 214, y: 66, a: v.b1, b: v.b1b, col: INK },
      ]),
      scene(fB(1), '#FFF4E6', [
        { t: 'phone', x: 40, y: 44, a: 'FOOD APP', b: 'Listing live', c: '0 reviews', col: '#B5520C' },
        { t: 'think', x: 170, y: 70, a: 'Order kab aayenge?' },
      ]),
      scene(fB(2), '#F4F0FA', [
        { t: 'big', x: 34, y: 66, a: v.sold, b: v.soldb, col: RED },
        { t: 'down', x: 214, y: 80 },
      ]),
      scene(fB(3), '#FDECEA', [
        { t: 'bin', x: 56, y: 82, s: 1.25 },
        { t: 'cash', x: 200, y: 110, a: v.bw, col: RED },
      ]),
    ],
    p1C: [
      scene(fC(0), '#EEF1F6', [
        { t: 'machine', x: 40, y: 74, s: 1.3, a: v.c1 },
        { t: 'think', x: 184, y: 36, a: 'Bada setup!' },
      ]),
      scene(fC(1), '#FFF4E6', [
        { t: 'cash', x: 36, y: 116, s: 1.15, a: '−' + v.c1, col: RED },
        { t: 'think', x: 180, y: 46, a: 'Ab order aayenge!' },
      ]),
      scene(fC(2), '#F4F0FA', [
        { t: 'cal', x: 56, y: 56, s: 1.15, a: 'MAHINA 1', b: v.c2, c: 'order' },
        { t: 'down', x: 206, y: 84 },
      ]),
      scene(fC(3), '#FDECEA', [
        { t: 'machine', x: 30, y: 86, s: 1.15, a: 'KHAALI' },
        { t: 'tired', x: 214, y: 80, s: 1.25 },
      ]),
    ],
    p3A: [
      {
        bg: '#FFF4E6',
        sub: d.itemShort + ' ₹' + d.P + ', saman ₹' + d.S + ' — “₹' + gap + ' bacha!”',
        hi: d.itemHi + ' ' + d.P + ' रुपये, सामान ' + d.S + ' — ' + gap + ' बचा!',
        props: [
          {
            t: 'phone',
            x: 34,
            y: 44,
            a: 'ORDER',
            b: d.itemShort + ' ₹' + d.P,
            c: 'saman ₹' + d.S,
            col: '#7A1FE0',
          },
          { t: 'think', x: 166, y: 70, a: '₹' + gap + ' munafa!' },
        ],
      },
      {
        bg: '#EEF3FF',
        sub: 'Mahine bhar ' + inr(d.qty) + ' ' + d.unitPl + ' ka order.',
        hi: 'महीने भर ' + d.qty + ' ' + d.unitPlHi + ' का ऑर्डर।',
        props: [
          { t: 'pile', x: 30, y: 84, s: 1.2 },
          { t: 'big', x: 214, y: 66, a: inr(d.qty), b: d.unitPl + ', 1 mahina', col: INK },
        ],
      },
      {
        bg: '#F4F0FA',
        sub: 'App ka hisaab: asli bachat ₹' + A + ' ' + u + '.',
        hi: 'ऐप का हिसाब: असली बचत ' + A + ' रुपये प्रति ' + uH + '।',
        props: [{ t: 'bill', x: 108, y: 20, lines: billLines(rowsA, RED) }],
      },
      {
        bg: '#FDECEA',
        sub: 'Socha ₹' + inr(thought) + '… mila ₹' + inr(Am) + '.',
        hi: 'सोचा ' + thought + ' रुपये… मिला ' + Am + '।',
        props: [
          { t: 'think', x: 24, y: 34, a: 'Socha ₹' + inr(thought) },
          { t: 'down', x: 44, y: 136 },
          { t: 'cash', x: 204, y: 118, a: '₹' + inr(Am), col: RED },
        ],
      },
    ],
    p3B: [
      {
        bg: '#EEF3FF',
        sub: 'Pehle saare kharche likhe — bachat sirf ₹' + A + '.',
        hi: 'पहले सारे खर्चे लिखे — बचत सिर्फ़ ' + A + '।',
        props: [{ t: 'bill', x: 108, y: 20, lines: billLines(rowsA, '#B86E00') }],
      },
      {
        bg: '#FFF4E6',
        sub: 'Offer band, sasta packing → ₹' + B + ' ' + u + '.',
        hi: 'ऑफ़र बंद, सस्ती पैकिंग — ' + B + ' रुपये प्रति ' + uH + '।',
        props: [
          { t: 'bill', x: 34, y: 20, lines: billLines(rowsB, GREEN) },
          { t: 'think', x: 192, y: 64, s: 0.95, a: 'Offer band!' },
        ],
      },
      {
        bg: '#EAF6EE',
        sub: 'Utne hi ' + inr(d.qty) + ' ' + d.unitPl + ' ka order.',
        hi: 'उतने ही ' + d.qty + ' ' + d.unitPlHi + ' का ऑर्डर।',
        props: [
          { t: 'pile', x: 30, y: 84, s: 1.2 },
          { t: 'big', x: 214, y: 66, a: inr(d.qty), b: d.unitPl + ', utne hi', col: INK },
        ],
      },
      {
        bg: '#E3F5EC',
        sub: 'Mahine ke end ₹' + inr(Bm) + ' — pakka munafa.',
        hi: 'महीने के एंड ' + Bm + ' रुपये — पक्का मुनाफ़ा।',
        props: [
          { t: 'cash', x: 40, y: 108, s: 1.2, a: '₹' + inr(Bm), col: GREEN },
          { t: 'up', x: 206, y: 70 },
        ],
      },
    ],
    p3C: [
      {
        bg: '#FFF4E6',
        sub: 'Price ghata ke ₹' + d.Pc + ' kiya.',
        hi: 'प्राइस घटा के ' + d.Pc + ' रुपये किया।',
        props: [
          { t: 'phone', x: 40, y: 44, a: 'PRICE', b: '₹' + d.P + ' → ₹' + d.Pc, c: 'sasta!', col: '#B5520C' },
          { t: 'think', x: 170, y: 70, a: 'Zyada bikega!' },
        ],
      },
      {
        bg: '#EEF3FF',
        sub: 'Order badhe — ' + inr(qC) + ' ' + d.unitPl + '.',
        hi: 'ऑर्डर बढ़े — ' + qC + ' ' + d.unitPlHi + '।',
        props: [
          { t: 'pile', x: 30, y: 84, s: 1.2 },
          { t: 'big', x: 214, y: 44, a: inr(qC), b: d.unitPl, col: INK },
          { t: 'up', x: 212, y: 146, s: 0.8 },
        ],
      },
      {
        bg: '#F4F0FA',
        sub: 'Par bachat sirf ₹' + C + ' ' + u + '.',
        hi: 'पर बचत सिर्फ़ ' + C + ' रुपये प्रति ' + uH + '।',
        props: [{ t: 'bill', x: 108, y: 20, lines: billLines(rowsC, RED) }],
      },
      {
        bg: '#FDECEA',
        sub: 'Zyada mehnat, munafa sirf ₹' + inr(Cm) + '.',
        hi: 'ज़्यादा मेहनत, मुनाफ़ा सिर्फ़ ' + Cm + ' रुपये।',
        props: [
          { t: 'tired', x: 50, y: 78, s: 1.3 },
          { t: 'cash', x: 200, y: 110, a: '₹' + inr(Cm), col: RED },
        ],
      },
    ],
  };

  return { story_key: storyKey(d.id), dish: d.id, money: m, stops, films, ideas: demoIdeas(d) };
}
