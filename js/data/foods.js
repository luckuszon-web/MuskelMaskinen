// Almindelige madvarer i typiske portioner: [navn, kcal, protein g]. Tal er afrundede gennemsnit (fx Frida/varedeklarationer).
export const FOODS = [
  ['Sødmælk 2,5 dl', 160, 9], ['Letmælk 2,5 dl', 115, 9], ['Skyr 2 dl', 120, 22], ['Whey 1 scoop', 120, 24],
  ['Havregryn 1 dl', 150, 5], ['Rugbrød 1 skive', 100, 4], ['Franskbrød 1 skive', 75, 3], ['Smør på 1 skive', 50, 0],
  ['Ost 1 skive', 70, 5], ['Pålæg 2 skiver', 30, 5], ['Leverpostej på 1 skive', 50, 2], ['Æg 1 stk', 75, 7],
  ['Kyllingebryst 150 g', 250, 45], ['Hakket oksekød 150 g', 270, 30], ['Laks 150 g', 300, 30], ['Tun 1 dåse', 110, 25],
  ['Ris kogt 2 dl', 200, 4], ['Pasta 100 g tør', 355, 12], ['Kartofler 200 g', 150, 4], ['Banan', 100, 1], ['Æble', 70, 0],
  ['Jordnøddesmør 1 spsk', 95, 4], ['Nødder 1 håndfuld', 185, 6], ['Proteinbar', 200, 20], ['Sodavand m. sukker 50 cl', 200, 0],
  ['Pizza hel', 1000, 40], ['Burgermenu', 1100, 35],
].map(([n, k, p]) => ({ n, k, p }));
