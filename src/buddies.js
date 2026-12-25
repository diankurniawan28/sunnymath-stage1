// Buddy companions: unique personalities, bilingual phrases, voice pitch, and unlockable accessories

export const ACCESSORIES = [
  { id: 'none', emoji: '✨', en: 'Natural', idName: 'Asli', starsReq: 0 },
  { id: 'scarf', emoji: '🧣', en: 'Cozy Scarf', idName: 'Syal Hangat', starsReq: 3 },
  { id: 'glasses', emoji: '🕶️', en: 'Star Glasses', idName: 'Kacamata Keren', starsReq: 6 },
  { id: 'gradcap', emoji: '🎓', en: 'Smart Cap', idName: 'Topi Pintar', starsReq: 10 },
  { id: 'partyhat', emoji: '🎉', en: 'Party Hat', idName: 'Topi Pesta', starsReq: 15 },
  { id: 'crown', emoji: '👑', en: 'Super Crown', idName: 'Mahkota Super', starsReq: 24 }
];

export const BUDDIES = [
  {
    id: '🦉',
    name: 'Ollie',
    kindEn: 'Wise Owl',
    kindId: 'Burung Hantu Bijak',
    pitch: 1.04,
    greetings: [
      { en: 'Hoo-ray, {name}! Ready for a clever challenge?', id: 'Hoo-hore, {name}! Siap tantangan seru hari ini?' },
      { en: 'Fun fact, {name}: owls can turn their heads almost all the way around!', id: 'Fakta seru, {name}: burung hantu bisa menoleh hampir ke belakang lho!' },
      { en: 'Think carefully, {name}. You have a super brain!', id: 'Pikir pelan-pelan ya, {name}. Otakmu cerdas sekali!' }
    ],
    praise: [
      { en: 'Wise answer, {name}!', id: 'Jawaban bijak sekali, {name}!' },
      { en: 'Hoo-hoo! Nailed it, {name}!', id: 'Hoo-hoo! Tepat sekali, {name}!' }
    ],
    tryAgain: [
      { en: 'Good try, {name}. Let us check the hint together!', id: 'Usaha bagus, {name}. Yuk lihat petunjuknya bersama!' }
    ],
    dressMsg: {
      en: 'Oh! I look so smart in this, {name}!',
      id: 'Wah! Ollie jadi makin keren pakai ini, {name}!'
    }
  },
  {
    id: '🐼',
    name: 'Pip',
    kindEn: 'Chill Panda',
    kindId: 'Panda Santai',
    pitch: 1.08,
    greetings: [
      { en: 'Hi {name}! Let us learn nicely and relaxed!', id: 'Hai {name}! Yuk belajar santai tapi seru!' },
      { en: 'Fun fact, {name}: pandas love eating bamboo all day!', id: 'Fakta lucu, {name}: panda suka makan bambu hampir seharian!' },
      { en: 'No rush, {name}. Step by step is awesome!', id: 'Santai aja ya, {name}. Pelan-pelan pasti bisa!' }
    ],
    praise: [
      { en: 'Bamboo-licious, {name}!', id: 'Keren banget kayak bambu segar, {name}!' },
      { en: 'Yay! Happy panda dance for {name}!', id: 'Hore! Pip joget senang untuk {name}!' }
    ],
    tryAgain: [
      { en: 'Oopsie, no worries {name}! Try again calmly.', id: 'Ups, nggak apa-apa {name}! Coba lagi dengan santai ya.' }
    ],
    dressMsg: {
      en: 'Hehe, Pip feels so cozy now, {name}!',
      id: 'Hehe, Pip jadi nyaman dan lucu banget, {name}!'
    }
  },
  {
    id: '🦊',
    name: 'Finn',
    kindEn: 'Brave Fox',
    kindId: 'Rubah Petualang',
    pitch: 1.12,
    greetings: [
      { en: 'Let us go on a learning quest, {name}!', id: 'Ayo mulai petualangan belajar hari ini, {name}!' },
      { en: 'Ready to grab some shiny stars, {name}?', id: 'Siap berburu bintang berkilau, {name}?' },
      { en: 'Zoom! You are my favorite explorer, {name}!', id: 'Wush! Kamu teman petualang favorit Finn, {name}!' }
    ],
    praise: [
      { en: 'Fast and sharp, {name}!', id: 'Cepat dan tepat sekali, {name}!' },
      { en: 'Adventure win, {name}!', id: 'Misi berhasil, {name}!' }
    ],
    tryAgain: [
      { en: 'Almost caught it, {name}! One more jump!', id: 'Hampir dapat, {name}! Lompat sekali lagi yuk!' }
    ],
    dressMsg: {
      en: 'Awesome gear for our adventure, {name}!',
      id: 'Keren banget buat petualangan kita, {name}!'
    }
  },
  {
    id: '🐰',
    name: 'Bibi',
    kindEn: 'Sunny Bunny',
    kindId: 'Kelinci Ceria',
    pitch: 1.16,
    greetings: [
      { en: 'Hop hop, hello {name}! So happy to see you!', id: 'Hop hop, halo {name}! Bibi senang sekali bertemu kamu!' },
      { en: 'Fun fact, {name}: bunnies hop high when they feel joyful!', id: 'Fakta seru, {name}: kelinci melompat tinggi saat sedang senang!' },
      { en: 'Big smile today, {name}! Let us play!', id: 'Senyum lebar hari ini ya, {name}! Ayo main!' }
    ],
    praise: [
      { en: 'Hop-hop hooray, {name}!', id: 'Hop-hop hore, {name}!' },
      { en: 'Sweet work, {name}! Big bunny hug!', id: 'Hebat banget, {name}! Peluk hangat dari Bibi!' }
    ],
    tryAgain: [
      { en: 'You can do it, {name}! Bibi believes in you!', id: 'Kamu pasti bisa, {name}! Bibi percaya padamu!' }
    ],
    dressMsg: {
      en: 'Yay! Bibi loves this outfit, {name}!',
      id: 'Hore! Bibi suka banget pakai ini, {name}!'
    }
  }
];

export function getBuddy(avatarEmoji) {
  return BUDDIES.find((b) => b.id === avatarEmoji) || BUDDIES[0];
}

export function formatBuddyLine(template, name) {
  const safeName = (name || '').trim() || 'friend';
  return template.replace(/\{name\}/g, safeName);
}

export function formatBuddyLineId(template, name) {
  const safeName = (name || '').trim() || 'teman kecil';
  return template.replace(/\{name\}/g, safeName);
}

export function isAccessoryUnlocked(accId, totalStars) {
  const found = ACCESSORIES.find((a) => a.id === accId);
  return found ? totalStars >= found.starsReq : false;
}
