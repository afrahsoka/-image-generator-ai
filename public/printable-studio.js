(() => {
  const esc = v => String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const packs = {
    complete:"Complete Early Learning Pack",
    literacy:"Early Literacy & Phonics Pack",
    math:"Early Math Pack",
    logic:"Logic, Shapes & Patterns Pack",
    motor:"Fine Motor Skills Pack",
    nature:"Plants & Nature Observation Pack"
  };
  const page = (title, subtitle, body, age) => ({title,subtitle,body,age});
  const promptBox = (label, text) => '<div class="task"><b>'+label+'</b><p>'+text+'</p></div>';
  const choices = (q, opts) => '<div class="task"><b>'+q+'</b><div class="choices">'+opts.map(x=>'<span>□ '+x+'</span>').join('')+'</div></div>';
  const writing = (label) => '<div class="write-line">'+label+' __________________________________________</div>';
  function literacy(age) {
    if(age==="2-3") return [
      page("Letter Look & Match","Adult-guided letter awareness. Point, name and match.",'<div class="big-letter">A　B　C</div>'+choices("Point to A.",["A","B","C"])+choices("Find the same letter: B",["A","B","C"])+promptBox("Say together","A is for apple. B is for ball. C is for cup."),age),
      page("Sound Listening","Listen to the first sound. The adult says each word slowly.",choices("Apple begins with:",["A","M"])+choices("Ball begins with:",["B","S"])+choices("Sun begins with:",["S","T"])+writing("Draw or name something that starts with A"),age)
    ];
    if(age==="4-5") return [
      page("Letter Formation: A–F","Trace each uppercase and lowercase letter, then write it.",'<div class="trace-grid">'+["A a","B b","C c","D d","E e","F f"].map(x=>'<div class="trace-card"><strong>'+x+'</strong><div class="trace-guides">'+x+'　'+x+'　'+x+'</div>'+writing("Write")+'</div>').join('')+'</div>',age),
      page("Beginning Sounds","Choose the letter that matches the first sound.",choices("1. apple",["A","M","S"])+choices("2. moon",["T","M","B"])+choices("3. sun",["S","D","P"])+choices("4. table",["F","T","L"]),age)
    ];
    return [
      page("Word Building: CVC","Add the missing vowel to complete each short word.",["c_t","p_n","s_n","h_t"].map((x,i)=>promptBox((i+1)+". Complete the word",x.replace("_","____"))).join("")+writing("Write one more CVC word"),age),
      page("Read & Understand","Read the short passage, then answer in a complete sentence.",'<div class="reading">Sam has a red bag. A map is in the bag. Sam can see a big tree.</div>'+choices("1. What color is the bag?",["Red","Blue","Green"])+choices("2. What is in the bag?",["A map","A cup","A pen"])+writing("3. What can Sam see?"),age)
    ];
  }
  function math(age) {
    if(age==="2-3") return [
      page("Count Small Groups","Count aloud with an adult. Point to each dot once.",'<div class="count-grid">'+["●","● ●","● ● ●"].map((x,i)=>'<div class="math-card"><span class="dots">'+x+'</span>'+choices("How many?",[String(i+1),String(i+2)])+'</div>').join('')+'</div>',age),
      page("More or Fewer","Look at the groups. Circle the group with more dots.",choices("Which group has more?",["● ● ●","●"])+choices("Which group has fewer?",["● ●","● ● ● ●"]),age)
    ];
    if(age==="4-5") return [
      page("Count & Write","Count each group and write the total.",'<div class="count-grid">'+["● ● ●","● ● ● ●","● ●","● ● ● ● ●"].map((x,i)=>'<div class="math-card"><span class="dots">'+x+'</span><p>'+(i+1)+'. How many? ______</p></div>').join('')+'</div>',age),
      page("Add Within 10","Use counters, drawings or fingers to solve.",["2 + 1","3 + 2","4 + 1","2 + 2","5 + 3"].map((x,i)=>promptBox((i+1)+". Solve",x+" = ____")).join(""),age)
    ];
    return [
      page("Addition & Subtraction","Solve each equation. Show your thinking with a drawing if needed.",["14 + 5","23 + 6","18 - 4","30 - 7","12 + 8"].map((x,i)=>promptBox((i+1)+". Solve",x+" = ____")).join(""),age),
      page("Place Value","Write the tens and ones in each number.",["24","31","46","58"].map((x,i)=>promptBox((i+1)+". Number "+x,"Tens: ____   Ones: ____")).join(""),age)
    ];
  }
  function logic(age) {
    if(age==="2-3") return [
      page("Match the Shapes","Point to the shape that matches the first shape.",'<div class="shape-row"><span>○</span><span>□</span><span>△</span></div>'+choices("Match the circle.",["○","□"])+choices("Match the triangle.",["□","△"]),age),
      page("Copy a Pattern","Use blocks or draw shapes to copy each pattern.",'<div class="pattern-row">○　□　○　□　____</div><div class="pattern-row">△　△　○　△　△　____</div>'+writing("Draw your own two-shape pattern"),age)
    ];
    if(age==="4-5") return [
      page("Shape Search","Name each shape and draw one real-world example.",'<div class="shape-grid">'+["Circle","Square","Triangle","Rectangle"].map((x,i)=>'<div><i class="shape '+x.toLowerCase()+'"></i><b>'+x+'</b></div>').join('')+'</div>'+writing("Something shaped like a circle")+writing("Something shaped like a rectangle"),age),
      page("Continue the Pattern","Choose what comes next in each repeating sequence.",choices("1. ○ □ ○ □ ___",["○","△","□"])+choices("2. △ △ ○ △ △ ___",["○","□","△"])+choices("3. A B B A B B ___",["A","B","C"]),age)
    ];
    return [
      page("Pattern Rules","Find the rule and write the next two items.",promptBox("1. 2, 4, 6, 8, __, __","Rule: __________________")+promptBox("2.  red, blue, blue, red, blue, blue, __, __","Rule: __________________")+promptBox("3.  triangle, square, circle, triangle, square, __","Rule: __________________"),age),
      page("Sort & Classify","Sort by the stated property. Write each item in the right group.",promptBox("Shapes with 3 sides","____________________________")+promptBox("Shapes with 4 equal sides","____________________________")+promptBox("Explain one way a rectangle and square are alike.","____________________________________________"),age)
    ];
  }
  function motor(age) {
    const trace = age==="2-3" ? "Trace the wide path with a finger first. An adult can help hold the pencil." : age==="4-5" ? "Trace slowly from the start dot to the finish star. Then try without tracing." : "Follow the numbered route, then draw a matching route of your own.";
    return [
      page("Pencil Control Paths",trace,'<div class="path-task"><b>1. Straight path</b><svg viewBox="0 0 600 90" role="img" aria-label="Straight tracing path"><path d="M25 45 H575"/></svg><b>2. Curved path</b><svg viewBox="0 0 600 110" role="img" aria-label="Curved tracing path"><path d="M25 75 C120 0 220 110 310 45 S480 0 575 65"/></svg><b>3. Zigzag path</b><svg viewBox="0 0 600 100" role="img" aria-label="Zigzag tracing path"><path d="M25 80 L115 20 L205 80 L295 20 L385 80 L475 20 L575 80"/></svg></div>',age),
      page("Trace, Draw & Control","Practice controlled pencil movements. Take breaks when needed.",'<div class="motor-grid">'+["○","□","△","◇","〰","⋯"].map((x,i)=>'<div class="motor-card"><b>'+(i+1)+'. Trace</b><div>'+x+'　'+x+'　'+x+'</div><p>Draw it here:</p><div class="draw-space"></div></div>').join('')+'</div>',age)
    ];
  }
  function nature(age) {
    return [
      page("Plant Observation","Observe a real plant with an adult. Never taste unknown plants.",'<div class="observation-box">Draw what you observe here.</div>'+choices("Which parts can you see?",["Leaf","Stem","Flower"])+writing("One detail I noticed"),age),
      page("Plant Parts & Needs","Connect the plant part or need to its job.",choices("Roots help a plant:",["Take in water","Make seeds"])+choices("Leaves help a plant:",["Use sunlight","Hold soil"])+choices("Plants need:",["Water and light","Candy and toys"]),age)
    ];
  }
  function buildActivities(type,age) {
    const sections=[];
    if(type==="complete"||type==="literacy") sections.push(...literacy(age));
    if(type==="complete"||type==="math") sections.push(...math(age));
    if(type==="complete"||type==="logic") sections.push(...logic(age));
    if(type==="complete"||type==="motor") sections.push(...motor(age));
    if(type==="complete"||type==="nature") sections.push(...nature(age));
    return sections;
  }
  function answerList(type,age) {
    const a=[];
    if(type==="complete"||type==="literacy"){
      if(age==="2-3") a.push("Letter Look & Match: A; B. Sound Listening: A; B; S. Adult accepts a spoken or drawn example.");
      else if(age==="4-5") a.push("Beginning Sounds: 1) A; 2) M; 3) S; 4) T. Letter Practice: uppercase and lowercase A–F.");
      else a.push("Word Building: cat, pen, sun, hat. Reading: 1) Red; 2) A map; 3) Sam can see a big tree.");
    }
    if(type==="complete"||type==="math"){
      if(age==="2-3") a.push("Count Small Groups: 1, 2, 3. More or Fewer: 3 dots; 2 dots.");
      else if(age==="4-5") a.push("Count & Write: 3, 4, 2, 5. Add Within 10: 3, 5, 5, 4, 8.");
      else a.push("Addition & Subtraction: 19, 29, 14, 23, 20. Place Value: 24 = 2 tens/4 ones; 31 = 3/1; 46 = 4/6; 58 = 5/8.");
    }
    if(type==="complete"||type==="logic"){
      if(age==="2-3") a.push("Match the Shapes: circle; triangle. Patterns: first sequence continues with circle; second sequence continues with circle.");
      else if(age==="4-5") a.push("Patterns: 1) circle; 2) circle; 3) A. Shape examples may vary.");
      else a.push("Pattern Rules: 1) 10, 12; add 2. 2) red, blue; repeat red-blue-blue. 3) circle; repeat triangle-square-circle. Sorting: triangle has 3 sides; square has 4 equal sides; a square has 4 equal sides.");
    }
    if(type==="complete"||type==="nature") a.push("Plant Observation: answers depend on the observed plant. Plant Parts & Needs: roots take in water; leaves use sunlight; plants need water and light.");
    if(type==="complete"||type==="motor") a.push("Pencil Control and Trace, Draw & Control: open-ended motor practice. Review controlled movement and effort, not artistic accuracy.");
    return a;
  }
  function studentDirections(title,age) {
    const level=age==="2-3"?"Work with your adult. Point, say, match or draw.":age==="4-5"?"Look carefully. Try each item, then check your work.":"Read each task. Show your thinking with words, numbers or drawings.";
    const specific={
      "Letter Look & Match":"Look at each letter. Point to the matching letter.",
      "Sound Listening":"Listen as your adult says each word. Choose its first sound.",
      "Letter Formation: A–F":"Trace each letter from left to right, then write it on the line.",
      "Beginning Sounds":"Say each word aloud. Circle the letter for its first sound.",
      "Word Building: CVC":"Read each word. Write the missing vowel in the blank.",
      "Read & Understand":"Read the passage. Answer the questions using details from the text.",
      "Count Small Groups":"Touch each dot once as you count. Choose the number.",
      "More or Fewer":"Look at both groups. Choose the group with more or fewer dots.",
      "Count & Write":"Count each group carefully. Write the total.",
      "Add Within 10":"Solve each addition problem. Write the answer.",
      "Addition & Subtraction":"Solve each number sentence. Check your calculation.",
      "Place Value":"Write how many tens and ones are in each number.",
      "Match the Shapes":"Look at the first shape. Choose the shape that is the same.",
      "Copy a Pattern":"Look at the order. Draw the next shape to continue the pattern.",
      "Shape Search":"Name each shape. Draw an object with the same shape.",
      "Continue the Pattern":"Find what repeats. Choose the next item.",
      "Pattern Rules":"Work out the rule. Write the next two items.",
      "Sort & Classify":"Sort the shapes by their properties. Explain your choice.",
      "Pencil Control Paths":"Start at the left. Trace each path slowly without lifting your pencil.",
      "Trace, Draw & Control":"Trace each symbol, then practise drawing it in the space.",
      "Plant Observation":"Look closely at a real plant. Draw only what you can observe.",
      "Plant Parts & Needs":"Choose the correct job or need for each plant."
    };
    return level+" "+(specific[title]||"Complete the activity carefully.");
  }
  function create(opts) {
    opts=opts||{};
    const age=["2-3","4-5","6-8"].includes(opts.ageGroup)?opts.ageGroup:"4-5";
    const type=packs[opts.packType]?opts.packType:"complete";
    const size=opts.paperSize==="US Letter"?"Letter":"A4";
    const inkFriendly=opts.printStyle==="ink";
    const pages=[page(packs[type],"Original, age-adjusted practice activities for classroom and homeschool.",'<div class="cover-art"><i class="circle"></i><i class="square"></i><i class="triangle"></i></div><div class="info-card"><p><b>Learning level:</b> Ages '+age+'</p><p><b>Includes:</b> Practice activities · Adult guide · Answer key</p><p><b>Format:</b> '+size+'</p></div><p class="write-line">Student: ______________________________________________</p><p class="write-line">Date: _________________________________________________</p>',age)];
    pages.push(page("Teacher & Parent Guide","Choose the right level of support for the learner.",'<div class="info-card"><h2>Learning goals</h2><ul><li>Practice skills at an age-appropriate level.</li><li>Build confidence through short, varied activities.</li><li>Invite learners to explain, point, draw or write their thinking.</li></ul></div><div class="info-card"><h2>How to use</h2><ol><li>Model the first item and check understanding.</li><li>Complete one page at a time; pause when attention fades.</li><li>Review with the answer key and celebrate progress.</li></ol></div><div class="info-card"><h2>Age-level guidance</h2><p>'+({"2-3":"Ages 2–3: adult-guided, oral, large-format tasks. Focus on pointing, matching, counting small groups and free tracing.","4-5":"Ages 4–5: short independent tasks, letter formation, counting to 5, simple addition and repeating patterns.","6-8":"Ages 6–8: early reading comprehension, addition/subtraction, place value, pattern rules and written explanations."}[age])+'</p></div><p class="small-note">These are practice materials, not a standardized assessment or a replacement for local curriculum requirements.</p>',age));
    pages.push(...buildActivities(type,age));
    pages.push(page("Answer Key & Review Notes","Suggested answers for closed-response tasks. Open-ended tasks are reviewed by observation.",'<div class="info-card"><ol>'+answerList(type,age).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div><div class="info-card"><h2>Review notes</h2><p>Accept reasonable differences in handwriting, drawings and oral responses. For tracing tasks, look for steady direction and effort. For observation tasks, accept evidence from the learner’s actual environment.</p></div><p class="write-line">Teacher / parent notes: _____________________________________</p><p class="write-line">_________________________________________________________</p>',age));
    let css='@page{size:'+size+';margin:13mm}*{box-sizing:border-box}body{margin:0;color:#24242b;font:11pt/1.45 Arial,sans-serif}.page{position:relative;page-break-after:always;break-after:page;padding:0 1mm 10mm}.page:last-child{page-break-after:auto;break-after:auto}.page-head{display:flex;justify-content:space-between;border-bottom:1px solid #bbb;padding-bottom:7px;font-size:8pt;color:#666}h1{font-size:24pt;margin:18px 0 4px;color:#7e3650}h2{font-size:14pt;margin:14px 0 7px}.subtitle{color:#555;margin:0 0 16px}.cover-art{height:135px;display:flex;align-items:center;justify-content:center;gap:25px;background:#fff5f7;border:1px solid #edcbd5;border-radius:14px;margin:20px 0}.cover-art i{display:block;width:65px;height:65px;background:#f2a9bf}.circle{border-radius:50%}.square{border-radius:8px;background:#9fc8bb}.triangle{width:0!important;height:0!important;background:transparent!important;border-left:36px solid transparent;border-right:36px solid transparent;border-bottom:68px solid #e8c77c}.info-card,.task,.trace-card,.math-card{border:1px solid #ccc;border-radius:8px;padding:10px 12px;margin:10px 0}.task p{margin:7px 0}.choices{display:flex;gap:20px;flex-wrap:wrap;margin-top:8px}.write-line{margin:16px 0;border-bottom:1px solid #aaa;padding-bottom:7px}.big-letter{text-align:center;font-size:52pt;letter-spacing:15px;color:#89536a;background:#fff5f7;padding:15px}.trace-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.trace-card{min-height:110px}.trace-card strong{font-size:23pt;color:#8a4961}.trace-guides{font-size:16pt;color:#aaa;border-bottom:1px dashed #aaa;padding:10px 0}.count-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dots{font-size:22pt;letter-spacing:5px}.math-card{padding:10px}.shape-row,.pattern-row{display:flex;justify-content:space-around;align-items:center;border:1px solid #ccc;padding:12px;margin:10px 0;font-size:23pt}.shape-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center}.shape-grid>div{border:1px solid #ccc;border-radius:8px;padding:10px 2px}.shape{display:block;width:38px;height:38px;margin:0 auto 7px;background:#b8cfe3}.shape.square{background:#e8c77c}.shape.triangle{width:0;height:0;border-left:20px solid transparent;border-right:20px solid transparent;border-bottom:38px solid #9fc8bb;background:none}.shape.rectangle{width:52px;height:28px;background:#e5a9ba}.path-task svg{width:100%;height:auto;margin:5px 0 12px}.path-task path{fill:none;stroke:#888;stroke-width:3;stroke-dasharray:8 8;stroke-linecap:round}.motor-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.motor-card{border:1px solid #ccc;border-radius:8px;padding:10px}.motor-card div{font-size:22pt;color:#aaa;letter-spacing:8px;padding:10px 0}.draw-space{height:70px;border:1px dashed #aaa}.observation-box{height:210px;border:2px dashed #aaa;border-radius:9px;padding:10px;color:#777;margin:10px 0}.reading{font-size:15pt;line-height:1.7;background:#f7f7f7;padding:14px;border-radius:8px}.page-foot{border-top:1px solid #bbb;padding-top:6px;display:flex;justify-content:space-between;font-size:8pt;color:#666;margin-top:18px}@media screen{body{background:#eee}.page{background:#fff;max-width:820px;margin:18px auto;padding:16mm;min-height:1050px;box-shadow:0 2px 14px #0002}}@media print{.page{min-height:0}.page-foot{break-inside:avoid}}';
    css+='.student-instruction{border:1.5px solid #b77b91;border-left-width:5px;border-radius:8px;padding:9px 12px;margin:12px 0 15px;background:#fff8fa;break-inside:avoid}.student-instruction b{font-size:9pt;text-transform:uppercase;letter-spacing:.6px;color:#75465a}.student-instruction p{margin:4px 0 0;font-size:10pt;line-height:1.45}';
    css+='h1{font-family:Georgia,serif;letter-spacing:-.4px;line-height:1.12;padding-bottom:8px;border-bottom:3px solid #e8c4ce}h2{font-family:Georgia,serif;color:#68404b;border-bottom:1px solid #e7dadd;padding-bottom:5px}.page-head{font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#76565d;border-bottom:2px solid #e8c4ce;padding:0 0 9px}.page-foot{margin-top:24px;padding-top:9px;border-top:1px solid #d8c9cc;font-weight:600;letter-spacing:.2px}.subtitle{font-size:10.5pt;line-height:1.55;max-width:95%;color:#66575b}.info-card,.task,.trace-card,.math-card,.motor-card{border-color:#d9cbd0;border-radius:10px;padding:13px 14px;margin:12px 0;break-inside:avoid}.info-card h2{margin-top:2px}.info-card li{padding-left:3px;margin:6px 0}.choices{gap:12px 22px;padding:8px 10px;background:#fffafb;border:1px solid #eee1e4;border-radius:8px}.write-line{min-height:27px;margin:20px 0;border-bottom:1px solid #8e8587}.cover-art{height:150px;border:1px solid #e5cbd2;background:linear-gradient(135deg,#fff8fa,#f8eef1);border-radius:16px}.big-letter{border:1px solid #eadde0;border-radius:12px}.trace-grid,.count-grid,.motor-grid{gap:11px}.trace-card{min-height:125px}.trace-guides{min-height:44px;color:#8e8587}.shape-grid{gap:10px}.shape-grid>div{border-color:#d9cbd0;border-radius:10px;padding:14px 5px}.path-task svg{margin:8px 0 16px}.path-task path{stroke:#777;stroke-width:3.5;stroke-dasharray:6 7}.draw-space{height:82px;border-radius:6px}.observation-box{height:230px;border-color:#aaa;border-radius:12px}.reading{background:#faf7f8;border:1px solid #e8dfe1;border-radius:10px;padding:17px;font-size:15pt}.task{line-height:1.65}.page{min-height:250mm}.page:last-child{min-height:0}@media screen{body{padding:1px 0 30px}.page{border:1px solid #e8dfe1;border-radius:3px}.page-head,.page-foot{color:#65545a}}@media print{body{font-size:11pt}.page{padding-bottom:8mm;min-height:0}.page-head,.page-foot{color:#333}.cover-art,.big-letter,.reading,.choices{print-color-adjust:economy;-webkit-print-color-adjust:economy}.info-card,.task,.trace-card,.math-card,.motor-card,.observation-box{break-inside:avoid;page-break-inside:avoid}h1,h2{break-after:avoid;page-break-after:avoid}.path-task svg{max-height:58mm}}';
    if(inkFriendly) css+='body{color:#111}.page-head,.page-foot,.subtitle{color:#222}.cover-art{background:#fff;border:1px solid #555}.cover-art i{background:#fff;border:2px solid #222}.circle{background:#fff}.square{background:#fff;border:2px solid #222}.triangle{border-bottom-color:#fff;filter:drop-shadow(0 0 0 #222)}h1,h2,.big-letter,.trace-card strong,.hub-cta{color:#111}.big-letter,.reading,.choices,.info-card,.task,.trace-card,.math-card,.motor-card,.shape-grid>div{background:#fff;border-color:#777}.trace-guides,.motor-card div{color:#555}.shape{background:#fff;border:2px solid #222}.shape.square,.shape.rectangle{background:#fff;border:2px solid #222}.shape.triangle{border-left-color:transparent;border-right-color:transparent;border-bottom-color:#fff}.path-task path{stroke:#444}.observation-box{border-color:#555;color:#333}.write-line{border-bottom-color:#555}.cover-art,.big-letter,.reading,.choices{print-color-adjust:exact;-webkit-print-color-adjust:exact}';
    const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(packs[type])+'</title><style>'+css+'</style></head><body>'+pages.map((p,i)=>'<section class="page"><header class="page-head"><span>TUTUBERRY LEARNING STUDIO</span><span>AGES '+esc(age)+'</span></header><h1>'+p.title+'</h1><p class="subtitle">'+p.subtitle+'</p>'+(i>=2&&i<pages.length-1?'<div class="student-instruction"><b>Student instructions</b><p>'+esc(studentDirections(p.title,age))+'</p></div>':'')+p.body+'<footer class="page-foot"><span>Name: __________________________</span><span>'+String(i+1).padStart(2,"0")+' / '+String(pages.length).padStart(2,"0")+'</span></footer></section>').join('')+'<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),500));<\\/script></body></html>';
    const win=window.open("","_blank");
    if(!win)return {ok:false,error:"The printable window was blocked. Allow pop-ups for this site, then try again."};
    win.document.open();win.document.write(html);win.document.close();
    return {ok:true,pageCount:pages.length,title:packs[type],ageGroup:age,paperSize:size};
  }
  window.PrintableStudio={create,availablePacks:Object.keys(packs),ageGroups:["2-3","4-5","6-8"]};
})();