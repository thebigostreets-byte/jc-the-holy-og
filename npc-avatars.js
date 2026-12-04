const variants={
  civilian:{female:['civilian-01','civilian-04','civilian-06','civilian-08'],male:['civilian-02','civilian-03','civilian-05','civilian-07']},
  authority:{female:['authority-02','authority-05','authority-08'],male:['authority-01','authority-03','authority-04','authority-06','authority-07']},
  angel:{female:['angel-01','angel-02','angel-03','angel-04'],male:['angel-01','angel-02','angel-03','angel-04']},
  demon:{female:['demon-01','demon-02','demon-03','demon-04'],male:['demon-01','demon-02','demon-03','demon-04']},
};
export function avatarFor(faction,gender,slot=0){const choices=variants[faction]?.[gender]||variants[faction]?.male||variants.civilian.male;return choices[Math.abs(Math.trunc(slot)||0)%choices.length];}
