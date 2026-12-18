// A bedtime conversation. The crossings work even in silence.
export const lines=[
 [1.33,4.20,'Can you hear the sea?'],
 [7.61,10.18,'That little light. Is it coming this way?'],
 [11.22,13.58,'Mei! Hands in the boat.'],
 [14.26,17.25,'I’m teaching the water our song.'],
 [19.81,22.12,'Oh. We woke the moon.'],
 [23.12,25.51,'Wait. You can fly?'],
 [25.72,27.75,'Then why bring a boat?'],
 [28.14,31.65,'We didn’t know if you could.'],
 [32.56,35.59,'Also, I like boats.'],
 [46.38,49.54,'Ra, which one is home?'],
 [54.53,56.46,'Listen.'],
 [59.66,62.39,'That one.'],
 [62.84,65.55,'It sang the part we left out.'],
 [73.81,77.04,'What does it cost to cross?'],
 [77.46,79.73,'Light.'],
 [80.24,82.59,'I didn’t bring any.'],
 [93.01,95.87,'Mei?'],
 [96.18,99.64,'Who taught the water my part?']
]
export function dialogue(t){
 const row=lines.find(([a,b])=>t>=a&&t<b)
 return row?row[2]:''
}
