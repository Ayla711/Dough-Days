// Keep game ingredient ids in URLs and in the Blender "topping" property.
const choices={
 second:{berry:'奶油奶酪 · 双莓',cocoa:'巧克力酱 · 香蕉',fig:'蓝莓果酱 · 无花果',citrus:'柠檬凝乳 · 蓝莓'},
 spread:{pistachioCream:'开心果酱',jam:'草莓果酱',chocolate:'巧克力酱',sesame:'黑芝麻酱',cheese:'奶油奶酪',lemon:'柠檬凝乳',peanut:'花生酱',preserve:'蓝莓果酱'},
 fruit:{fig:'无花果',strawberry:'鲜切草莓',kiwi:'猕猴桃',banana:'香蕉',blueberry:'蓝莓',none:'不放水果'},
 garnish:{none:'不加装饰',mint:'薄荷',blueberry:'蓝莓',strawberry:'带蒂草莓',fig:'无花果'},
 herb:{mint:'薄荷',none:'无'}
}
const plate=(spread,fruit,garnish='none',herb='none')=>({
 spread,fruit,garnish,herb,
 second:({jam:'cocoa',cheese:'fig',sesame:'citrus',preserve:'citrus',peanut:'fig'})[spread]||'berry'
})
const recipes={
 C:plate('pistachioCream','fig','none','mint'),
 Jam:plate('jam','strawberry','blueberry','mint'),
 Lemon:plate('lemon','blueberry','mint'),
 Chocolate:plate('chocolate','banana','strawberry'),
 Cheese:plate('cheese','kiwi','blueberry','mint'),
 Sesame:plate('sesame','fig','strawberry'),
 Peanut:plate('peanut','banana','fig'),
 Preserve:plate('preserve','strawberry','mint')
}
const finishes={maple:'枫糖浆',powder:'糖粉'}
const finishId=(name,slice)=>slice===2?name+'2':name
const defaults={Peanut:['maple'],Lemon:['powder']}
const title=recipe=>choices.spread[recipe.spread]+' · '+choices.fruit[recipe.fruit]
const captions=Object.fromEntries(Object.entries(recipes).map(([key,recipe])=>[key,[title(recipe),...(defaults[key]||[]).map(id=>finishes[id])].join(' · ')]))
const fillings={
 'A-fill':['玫瑰果酱 · 核桃','#stage=fill&view=A'],
 'B-fill':['抹茶面团 · 奶油奶酪与双果','#stage=fill&view=B&flavour=matcha&paste=cheese&bits=cranberries,pistachios'],
 'Tomato-fill':['番茄罗勒酱 · 黑橄榄','#stage=fill&view=A&paste=tomato&bits=olives&toss=7']
}
module.exports={fillings,choices,recipes,title,captions,finishes,finishId,defaults}
