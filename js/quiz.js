/* Quiz engine + progress storage (no DOM code here, so it can be unit-tested in Node). */
(function (root) {
  'use strict';
  const MM = (root.MM = root.MM || {});
  const { shuffle } = MM.R;

  // ---------- progress storage (localStorage, with an in-memory fallback) ----------
  const KEY = 'jacquotMath.v1';
  try { if (!localStorage.getItem(KEY) && localStorage.getItem('jaquotMath.v1')) localStorage.setItem(KEY, localStorage.getItem('jaquotMath.v1')); } catch (_) {}
  try { if (!localStorage.getItem(KEY) && localStorage.getItem('mangoMaths.v1')) localStorage.setItem(KEY, localStorage.getItem('mangoMaths.v1')); } catch (_) {}
  const fresh = () => ({ v: 1, runs: {}, standards: {} });
  let memory = null;
  MM.store = {
    load() {
      if (MM.account && MM.account.active()) return MM.account.data();
      if (memory) return memory;
      try { const d = JSON.parse(root.localStorage.getItem(KEY)); if (d && d.v === 1) { memory = d; return d; } } catch (e) { /* private mode etc. */ }
      memory = fresh(); return memory;
    },
    save() { try { root.localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* ignore */ } },
    reset() { if (MM.account && MM.account.active()) return MM.account.reset(); memory = fresh(); MM.store.save(); },
    record(item, correct) {                       // per-standard accuracy
      if (MM.account && MM.account.active()) return MM.account.record({kind:"answer",standard:item.standard,correct});
      const d = MM.store.load(), s = d.standards[item.standard] || (d.standards[item.standard] = { right: 0, total: 0 });
      s.total++; if (correct) s.right++; MM.store.save();
    },
    finishRun(grade, strand, score, outOf) {
      if (MM.account && MM.account.active()) return MM.account.record({kind:"round",grade,strand,score,out_of:outOf});
      const d = MM.store.load(), k = grade + '|' + strand, r = d.runs[k] || (d.runs[k] = { attempts: 0, best: 0, last: 0, outOf });
      r.attempts++; r.last = score; r.best = Math.max(r.best, score); r.outOf = outOf; MM.store.save();
    }
  };

  // Fixed practice items stay out of single-skill generators and seeded daily rounds.
  // Grade, local standard, sub-strand, prompt, choices, key, feedback, visual, source reference, level.
  const practice = [
    ["1", "DH.2", "DR", "In a pictograph, if 1 smiley 😊 = 1 student, and you see 😊😊, how many students is that?", ["1", "2", "3"], 1, "Interprets pictographs where 1 unit = 1 data point.", "", "MT.1.DH.DR.1", "Practice"],
    ["1", "DH.2", "DR", "In a pictograph, if 🍎 = 1 apple, how many apples does 🍎🍎🍎 represent?", ["2", "3", "4"], 1, "Interprets pictographs where 1 unit = 1 data point.", "", "MT.1.DH.DR.1", "Practice"],
    ["1", "DH.2", "DI", "Look at the pictograph. 😊😊😊 represents students who like math. How many students is that if 1 😊 = 1 student?", ["2", "3", "4"], 1, "Reads and interprets data presented in simple pictographs.", "", "MT.1.DH.DI.2", "Practice"],
    ["1", "DH.1", "DC", "Which is a good way to record how many students brought lunch from home?", ["Draw a picture of the food", "Make a tally mark for each student", "Sing a song"], 1, "Records data using simple tally charts.", "", "MT.1.DH.DC.2", "Practice"],
    ["1", "DH.2", "DR", "In a pictograph, if one smiley face 😊 represents 1 student, and you see 😊😊😊😊, how many students is that?", ["3", "4", "5"], 1, "Constructs/reads pictographs where 1 unit = 1 data point.", "", "MT.1.DH.DR.1", "Practice"],
    ["1", "DH.2", "DI", "In a bar graph, the bar for \"Blue\" is taller than the bar for \"Red\". Which colour was chosen by more students?", ["Red", "Blue", "They are equal"], 1, "Interprets bar graphs using terms like \"taller/most\".", "", "MT.1.DH.DI.3", "Mastery"],
    ["1", "DH.2", "DR", "In a bar graph, if one block represents 1 student, and you see 4 blocks for 'Red', how many students like Red?", ["1", "4", "5"], 1, "Constructs/reads bar charts where one bar represents one unit.", "", "MT.1.DH.DR.2", "Practice"],
    ["1", "GT.1", "DS", "A ball is in a closed box. The ball is ___ the box.", ["inside", "above", "below"], 0, "Uses positional language (inside).", "", "MT.1.GT.DS.1", "Practice"],
    ["1", "GT.1", "DS", "A cat sits on the floor between the legs of a table. It is ___ the table.", ["under", "inside", "above"], 0, "Uses positional language to describe relative position.", "", "MT.1.GT.DS.1", "Practice"],
    ["1", "GT.2", "PS", "Which shape has 3 sides?", ["Square", "Triangle", "Circle"], 1, "Identifies and describes special two-dimensional shapes by their attributes.", "", "MT.1.GT.PS.2", "Mastery"],
    ["1", "GT.2", "PS", "How many sides does a triangle have?", ["3", "4", "5"], 0, "Identifies and describes special two-dimensional shapes by their attributes.", "", "MT.1.GT.PS.2", "Practice"],
    ["1", "GT.2", "SS", "Which object looks like a cylinder?", ["A ball", "A soup can", "A dice"], 1, "Classifies three-dimensional shapes based on real-life examples.", "", "MT.1.GT.SS.2", "Mastery"],
    ["1", "GT.1", "DS", "If you are facing North and turn to your right, which direction are you facing?", ["West", "East", "South"], 1, "Follows instructions involving directions (left/right).", "", "MT.1.GT.DS.2", "Practice"],
    ["1", "GT.2", "PS", "Which shape has 4 equal sides?", ["Pentagon", "Square", "Triangle"], 1, "Identifies and describes special two-dimensional shapes by their attributes.", "", "MT.1.GT.PS.2", "Mastery"],
    ["1", "NS.1", "UN", "Write the number: Twelve.", ["12", "21", "11"], 0, "Reads and writes numbers up to 20.", "", "MT.1.NS.UN.6", "Practice"],
    ["1", "NS.4", "OS", "What is 8 + 7?", ["14", "15", "16"], 1, "Mentally adds two one-digit numbers with totals up to 18.", "", "MT.1.NS.OS.5", "Practice"],
    ["1", "NS.3", "PR", "Which square is one-quarter shaded?", ["Square A", "Square B", "Square C"], 0, "One of four equal parts is shaded.", "<svg viewBox=\"0 0 300 100\" style=\"width:100%;max-width:360px\"><g transform=\"translate(18,4)\"><rect width=\"64\" height=\"64\" fill=\"white\" stroke=\"#15394d\" stroke-width=\"2\"/><rect width=\"32\" height=\"32\" fill=\"#087764\"/><path d=\"M32 0V64M0 32H64\" stroke=\"#15394d\"/><text x=\"32\" y=\"88\" text-anchor=\"middle\" fill=\"#15394d\">A</text></g><g transform=\"translate(118,4)\"><rect width=\"64\" height=\"64\" fill=\"white\" stroke=\"#15394d\" stroke-width=\"2\"/><rect width=\"32\" height=\"64\" fill=\"#087764\"/><path d=\"M32 0V64M0 32H64\" stroke=\"#15394d\"/><text x=\"32\" y=\"88\" text-anchor=\"middle\" fill=\"#15394d\">B</text></g><g transform=\"translate(218,4)\"><rect width=\"64\" height=\"64\" fill=\"white\" stroke=\"#15394d\" stroke-width=\"2\"/><rect width=\"64\" height=\"64\" fill=\"#087764\"/><path d=\"M32 0V64M0 32H64\" stroke=\"#15394d\"/><text x=\"32\" y=\"88\" text-anchor=\"middle\" fill=\"#15394d\">C</text></g></svg>", "MT.1.NS.PR.2", "Mastery"],
    ["1", "NS.1", "UN", "Count by 10s: 10, 20, 30, ___?", ["35", "40", "50"], 1, "Counts by 10s to 100.", "", "MT.1.NS.UN.1", "Practice"],
    ["1", "NS.3", "PR", "Which picture shows ONE-HALF (½) of the circle shaded?", ["◔", "◑", "●"], 1, "One of two equal parts is shaded.", "", "MT.1.NS.PR.2", "Mastery"],
    ["1", "NS.1", "UN", "How can you make the number 12?", ["10 + 1", "10 + 2", "10 + 3"], 1, "Demonstrates fluency by decomposing numbers (ten plus two).", "", "MT.1.NS.UN.9", "Mastery"],
    ["1", "NS.1", "NP", "Complete the pattern: 2, 4, 6, ___?", ["7", "8", "10"], 1, "Completes a sequence involving counting by 2s.", "", "MT.1.NS.NP.1", "Practice"],
    ["1", "NS.1", "UN", "Write the number: Fifteen.", ["15", "51", "105"], 0, "Reads and writes numbers up to 20.", "", "MT.1.NS.UN.6", "Practice"],
    ["1", "UM.3", "UT", "The little hand is on 9 and the big hand is on 12. What time is it?", ["9:00", "12:09", "9:30"], 0, "Tells time on the hour.", "", "MT.1.UM.UT.6", "Mastery"],
    ["1", "UM.5", "MW", "How can you make 15 cents using EC coins?", ["One 10-cent and one 5-cent", "Three 5-cents and one 10-cent", "Two 10-cents"], 0, "Represents amounts of money up to $20 using combinations of coins.", "", "MT.1.UM.MW.2", "Practice"],
    ["1", "UM.2", "MM", "Which unit would you use to measure the mass of a large bag of rice?", ["Grams", "Kilograms", "Litres"], 1, "Selects appropriate metric units for mass.", "", "MT.1.UM.MM.2", "Practice"],
    ["1", "UM.2", "LM", "Which object is likely longer than 1 metre?", ["A pencil", "A classroom door", "A book"], 1, "Uses a metre stick to identify objects longer than a metre.", "", "MT.1.UM.LM.3", "Mastery"],
    ["1", "UM.3", "UT", "The short hand is halfway between 4 and 5 and the long hand is on 6. What time is it?", ["4:30", "4:06", "6:20"], 0, "Tells and writes time on the half-hour.", "", "MT.1.UM.UT.6", "Mastery"],
    ["1", "UM.1", "MC", "Cup A holds the same amount as Cup B. Cup B holds less than Cup C. Which cup holds the most?", ["Cup A", "Cup B", "Cup C"], 2, "Uses comparative language to determine relative capacity.", "", "MT.1.UM.MC.2", "Mastery"],
    ["1", "UM.3", "UT", "Which word means 'a short time from now'?", ["Earlier", "Soon", "Yesterday"], 1, "Uses time vocabulary appropriately (soon).", "", "MT.1.UM.UT.4", "Practice"],
    ["2", "DH.2", "DI", "In a bar graph, the bar for 'Red' is higher than 'Blue'. Which colour is more popular?", ["Blue", "Red", "Same"], 1, "Reads and interprets data in simple bar charts using 'higher/more'.", "", "MT.2.DH.DI.1", "Practice"],
    ["2", "DH.2", "DI", "Which fruit got the most votes?", ["Apple", "Banana", "Orange"], 0, "The longest bar shows the most votes.", "<div style=\"text-align:left;max-width:18rem;margin:auto\"><div>Apple<div style=\"background:#06796a;height:16px;width:95%\"></div></div><div>Banana<div style=\"background:#06796a;height:16px;width:35%\"></div></div><div>Orange<div style=\"background:#06796a;height:16px;width:60%\"></div></div></div>", "MT.2.DH.DI.1", "Practice"],
    ["2", "DH.1", "DC", "To find out which fruit is most popular, what should we do first?", ["Draw a graph", "Ask a question that can be answered by data", "Eat the fruit"], 1, "Asks questions suitable for data collection.", "", "MT.2.DH.DC.1", "Practice"],
    ["2", "DH.3", "DR", "When making a bar chart, if 1 block represents 1 person, how many blocks do you need for 6 people?", ["5", "6", "7"], 1, "Constructs bar charts with one-to-one correspondence.", "", "MT.2.DH.DR.2", "Practice"],
    ["2", "DH.2", "DI", "A table shows: Monday=3, Tuesday=5, Wednesday=4. Which day had the FEWEST sales?", ["Monday", "Tuesday", "Wednesday"], 0, "Monday had 3 sales, fewer than 5 on Tuesday and 4 on Wednesday.", "", "MT.2.DH.DI.2", "Mastery"],
    ["2", "DH.2", "DI", "Look at the table: Apples=5, Bananas=3. How many more apples are there than bananas?", ["2", "3", "8"], 0, "Asks and answers questions based on data presented in simple tables.", "", "MT.2.DH.DI.2", "Mastery"],
    ["2", "GT.3", "SS", "Which solid shape has a circular face and can roll?", ["Cube", "Cylinder", "Pyramid"], 1, "Classifies solid shapes based on attributes (rolling/circular face).", "", "MT.2.GT.SS.1", "Practice"],
    ["2", "GT.3", "SS", "Which solid shape has 6 square faces?", ["Cube", "Cuboid", "Sphere"], 0, "Classifies solid shapes based on attributes (faces).", "", "MT.2.GT.SS.1", "Practice"],
    ["2", "GT.1", "PL", "Which line is straight?", ["⌒", "━━", "╱╲╱"], 1, "Distinguishes between curves and straight lines.", "", "MT.2.GT.PL.1", "Practice"],
    ["2", "GT.2", "PS", "A square has 4 sides. What is special about the sides of a square?", ["They are all different lengths", "They are all equal length", "Two are long and two are short"], 1, "Identifies properties of plane shapes (equal sides).", "", "MT.2.GT.PS.1", "Mastery"],
    ["2", "GT.3", "SS", "How many faces does a cube have?", ["4", "6", "8"], 1, "Classifies solid shapes based on the number of faces.", "", "MT.2.GT.SS.1", "Practice"],
    ["2", "GT.1", "PL", "Which line is curved?", ["━━", "⌒", "╱╲╱"], 1, "Distinguishes between curves and straight lines.", "", "MT.2.GT.PL.1", "Practice"],
    ["2", "NS.1", "UN", "In the number 82, what is the value of the digit 8?", ["8 ones", "8 tens", "8 hundreds"], 1, "Identifies place value (tens) in two-digit numbers.", "", "MT.2.NS.UN.5", "Mastery"],
    ["2", "NS.1", "UN", "In the number 63, what is the value of the digit 6?", ["6 ones", "6 tens", "6 hundreds"], 1, "Identifies place value (tens) in two-digit numbers.", "", "MT.2.NS.UN.5", "Mastery"],
    ["2", "NS.4", "OS", "What is 45 + 27?", ["62", "72", "82"], 1, "Adds two-digit numbers with regrouping.", "", "MT.2.NS.OS.2", "Mastery"],
    ["2", "NS.6", "PR", "If you cut a pizza into 4 equal slices and take 1 slice, what fraction do you have?", ["1/2", "1/4", "1/3"], 1, "Represents fractions of a whole using concrete contexts.", "", "MT.2.NS.PR.1", "Practice"],
    ["2", "NS.2", "NP", "Complete the sequence: 5, 10, 15, ___?", ["16", "20", "25"], 1, "Completes a sequence involving counting by 5s.", "", "MT.2.NS.NP.1", "Practice"],
    ["2", "NS.1", "UN", "In the number 45, what is the value of the digit 4?", ["4 ones", "4 tens", "4 hundreds"], 1, "Identifies place value (tens) in two-digit numbers.", "", "MT.2.NS.UN.5", "Mastery"],
    ["2", "NS.4", "OS", "What is 24 + 15?", ["39", "49", "29"], 0, "Adds two-digit numbers without regrouping.", "", "MT.2.NS.OS.2", "Practice"],
    ["2", "NS.4", "OS", "What is 52 - 18?", ["34", "44", "24"], 0, "Subtracts a one-digit/two-digit number with regrouping.", "", "MT.2.NS.OS.3", "Mastery"],
    ["2", "NS.1", "UN", "In the number 91, what is the value of the digit 9?", ["9 ones", "9 tens", "9 hundreds"], 1, "Identifies place value (tens) in two-digit numbers.", "", "MT.2.NS.UN.5", "Mastery"],
    ["2", "UM.4", "MW", "You buy a toy for $15. You pay with a $20 note. What is your change?", ["$5", "$10", "$15"], 0, "Calculates change from totals more than $1.", "", "MT.2.UM.MW.4", "Mastery"],
    ["2", "UM.3", "UT", "The short hand is halfway between 4 and 5 and the long hand is on 6. What time is it?", ["4:30", "4:06", "6:20"], 0, "Tells and writes time on the half-hour.", "", "MT.2.UM.UT.1", "Mastery"],
    ["2", "UM.2", "MC", "Which container holds more water? A cup or a bucket?", ["Cup", "Bucket", "They hold the same"], 1, "Compares capacity using phrases like 'holds more than'.", "", "MT.2.UM.MC.1", "Mastery"],
    ["2", "UM.1", "LM", "Estimate the length of your desk. Is it closer to 1 metre or 10 metres?", ["1 metre", "10 metres", "100 metres"], 0, "Estimates and measures lengths to the nearest metre.", "", "MT.2.UM.LM.1", "Practice"],
    ["2", "UM.3", "UT", "What does a.m. mean?", ["After Morning", "Before Noon", "At Midnight"], 1, "Uses abbreviations a.m. and p.m. correctly.", "", "MT.2.UM.UT.3", "Practice"],
    ["2", "UM.4", "MW", "You buy a toy for $8. You pay with a $10 note. How much change do you get?", ["$1", "$2", "$3"], 1, "Calculates change from totals more than $1.", "", "MT.2.UM.MW.4", "Mastery"],
    ["2", "UM.1", "MM", "Arrange these objects from lightest to heaviest: Feather, Book, Brick.", ["Brick, Book, Feather", "Feather, Book, Brick", "Book, Feather, Brick"], 1, "Arranges objects in order of mass.", "", "MT.2.UM.MM.3", "Practice"],
    ["2", "UM.2", "MC", "Which unit is best for recording the capacity of a swimming pool?", ["Millilitres", "Litres", "Grams"], 1, "Selects appropriate units for large capacities.", "", "MT.2.UM.MC.1", "Mastery"],
    ["2", "UM.4", "MW", "You buy a pencil for 15 cents. You pay with a 25-cent coin. What is your change?", ["5 cents", "10 cents", "15 cents"], 1, "Calculates change from totals less than $1.", "", "MT.2.UM.MW.4", "Mastery"],
    ["3", "DH.2", "DR", "In a pictograph, if 1 symbol 🍎 = 2 apples, how many apples do 4 symbols represent?", ["4", "6", "8"], 2, "Draws/interprets pictographs where 1 unit represents 2 units.", "", "MT.3.DH.DR.3", "Mastery"],
    ["3", "DH.2", "DR", "In a bar graph, if 1 block represents 5 students, how many students do 3 blocks represent?", ["8", "10", "15"], 2, "Interprets scaled bar graphs (1 unit = 5).", "", "MT.3.DH.DR.3", "Mastery"],
    ["3", "DH.2", "DR", "In a pictograph, if 1 symbol 🍎 = 10 apples, how many apples do 3 symbols represent?", ["10", "20", "30"], 2, "Draws/interprets pictographs where 1 unit represents 10 units.", "", "MT.3.DH.DR.3", "Mastery"],
    ["3", "DH.1", "DC", "Which question is best for collecting data about pets in our school?", ["Do you like animals?", "How many pets do you have?", "Are dogs cute?"], 1, "Creates specific questions that yield numerical data.", "", "MT.3.DH.DC.4", "Practice"],
    ["3", "DH.2", "DR", "In a pictograph, if 1 symbol 🍎 represents 2 apples, how many apples do 3 symbols represent?", ["3", "5", "6"], 2, "Draws/interprets pictographs where 1 unit represents 2 or 5 units.", "", "MT.3.DH.DR.3", "Mastery"],
    ["3", "DH.2", "DI", "A bar graph shows Rainfall: Jan=10cm, Feb=5cm, Mar=15cm. Which month had the MOST rainfall?", ["January", "February", "March"], 2, "Reads and interprets data presented in bar graphs.", "", "MT.3.DH.DI.1", "Practice"],
    ["3", "DH.2", "DR", "In a pictograph, if 1 symbol 🍎 = 5 apples, how many apples do 2 symbols represent?", ["5", "10", "15"], 1, "Draws/interprets pictographs where 1 unit represents 5 units.", "", "MT.3.DH.DR.3", "Mastery"],
    ["3", "DH.2", "DR", "In a bar graph, if one block represents 5 units, how many units do 2 blocks represent?", ["5", "10", "15"], 1, "Interprets scaled bar graphs (1 unit = 5).", "", "MT.3.DH.DR.3", "Mastery"],
    ["3", "GT.4", "PS", "If you fold a butterfly in half and the wings match, it has...", ["No symmetry", "Line symmetry", "Rotational symmetry"], 1, "Identifies objects that are symmetrical.", "", "MT.3.GT.PS.6", "Practice"],
    ["3", "GT.1", "UA", "A right angle is equal to a...", ["Half turn", "Quarter turn", "Full turn"], 1, "Associates quarter turn with right angle.", "", "MT.3.GT.UA.3", "Practice"],
    ["3", "GT.1", "PL", "Which line goes up and down?", ["Horizontal", "Vertical", "Diagonal"], 1, "Distinguishes between vertical and horizontal lines.", "", "MT.3.GT.PL.2", "Practice"],
    ["3", "GT.1", "UA", "A quarter turn is also known as a...", ["Straight angle", "Right angle", "Acute angle"], 1, "Associates a quarter turn with a right angle.", "", "MT.3.GT.UA.3", "Practice"],
    ["3", "GT.4", "PS", "If you fold a heart shape in half and both sides match perfectly, it has...", ["No symmetry", "Line symmetry", "Rotational symmetry"], 1, "Identifies objects that are symmetrical and draws lines of symmetry.", "", "MT.3.GT.PS.6", "Mastery"],
    ["3", "GT.3", "SS", "Which solid shape has no vertices (corners)?", ["Cube", "Pyramid", "Sphere"], 2, "Identifies faces, edges, and vertices of solid shapes.", "", "MT.3.GT.SS.1", "Practice"],
    ["3", "GT.4", "PS", "A star folds into two matching halves. What does this fold show?", ["No symmetry", "Line symmetry", "Rotational symmetry"], 1, "Identifies objects that are symmetrical.", "", "MT.3.GT.PS.6", "Practice"],
    ["3", "NS.1", "UN", "Round 23 to the nearest ten.", ["20", "30", "25"], 0, "Rounds two-digit numbers to the nearest ten.", "", "MT.3.NS.UN.5", "Mastery"],
    ["3", "NS.2", "OS", "What is 6 × 7?", ["42", "48", "36"], 0, "Recalls basic multiplication facts.", "", "MT.3.NS.OS.5", "Practice"],
    ["3", "NS.1", "UN", "Round 148 to the nearest ten.", ["140", "150", "100"], 1, "Rounds three-digit numbers to the nearest ten.", "", "MT.3.NS.UN.5", "Mastery"],
    ["3", "NS.3", "UN", "Is the number 8 odd or even?", ["Odd", "Even", "Neither"], 1, "Classifies numbers up to 50 as odd or even.", "", "MT.3.NS.UN.6", "Practice"],
    ["3", "NS.2", "OS", "What is 24 ÷ 4?", ["5", "6", "8"], 1, "Divides a two-digit number by a one-digit number using repeated subtraction/concepts.", "", "MT.3.NS.OS.7", "Mastery"],
    ["3", "NS.4", "PR", "Which fraction is equivalent to 1/2?", ["2/4", "1/3", "3/5"], 0, "Demonstrates equivalence between proper fractions.", "", "MT.3.NS.PR.5", "Mastery"],
    ["3", "NS.3", "UN", "Is the number 12 odd or even?", ["Odd", "Even", "Neither"], 1, "Classifies numbers up to 50 as odd or even.", "", "MT.3.NS.UN.6", "Practice"],
    ["3", "NS.3", "UN", "Is the number 15 odd or even?", ["Odd", "Even", "Neither"], 0, "Classifies numbers up to 50 as odd or even.", "", "MT.3.NS.UN.6", "Practice"],
    ["3", "NS.1", "UN", "Round 47 to the nearest ten.", ["40", "50", "45"], 1, "Rounds two-digit numbers to the nearest ten.", "", "MT.3.NS.UN.5", "Mastery"],
    ["3", "UM.1", "LM", "A square has sides of 4 cm. What is its perimeter?", ["8 cm", "12 cm", "16 cm"], 2, "Calculates perimeter of regular shapes.", "", "MT.3.UM.LM.5", "Mastery"],
    ["3", "UM.1", "LM", "The perimeter of a square is 20 cm. How long is one side?", ["4 cm", "5 cm", "10 cm"], 1, "Uses knowledge of perimeter to find missing side length.", "", "MT.3.UM.LM.4", "Mastery"],
    ["3", "UM.2", "MM", "Which unit would you use to measure the mass of a small apple?", ["Grams", "Kilograms", "Litres"], 0, "Identifies situations where gram is the most appropriate unit.", "", "MT.3.UM.MM.1", "Mastery"],
    ["3", "UM.1", "LM", "The distance around the outside of a shape is called its...", ["Area", "Perimeter", "Volume"], 1, "Defines perimeter.", "", "MT.3.UM.LM.4", "Practice"],
    ["3", "UM.1", "LM", "A square has sides of 5 cm. What is its perimeter?", ["10 cm", "20 cm", "25 cm"], 1, "Calculates perimeter of regular shapes.", "", "MT.3.UM.LM.5", "Mastery"],
    ["3", "UM.3", "UT", "What time is shown if the minute hand is on 3 and the hour hand is past 2?", ["2:15", "2:45", "3:15"], 0, "Tells time at quarter-hour intervals.", "", "MT.3.UM.UT.2", "Mastery"],
    ["3", "UM.1", "MM", "Which is heavier: 1 kg of feathers or 1 kg of stones?", ["Feathers", "Stones", "They are the same mass"], 2, "Understands that mass is independent of material type.", "", "MT.3.UM.MM.1", "Mastery"],
    ["3", "UM.1", "MC", "How many millilitres are in half a litre?", ["250 mL", "500 mL", "750 mL"], 1, "Converts fractional parts of litres to millilitres.", "", "MT.3.UM.MC.1", "Practice"],
    ["3", "UM.2", "LM", "A rectangle has sides of 4 cm and 2 cm. What is its perimeter?", ["6 cm", "8 cm", "12 cm"], 2, "Measures and utilizes measurements to determine perimeter of surfaces.", "", "MT.3.UM.LM.5", "Mastery"],
    ["4", "DH.3", "DI", "Data Set: 2, 5, 5, 8. What is the MODE?", ["2", "5", "8"], 1, "Identifies the mode (most frequent value) in a data set.", "", "MT.4.DH.DI.1", "Mastery"],
    ["4", "DH.3", "DI", "If a table shows: Mon=5, Tue=8, Wed=5, Thu=9. What is the mode?", ["5", "8", "9"], 0, "Identifies the mode (most frequent value) in a data set.", "", "MT.4.DH.DI.1", "Mastery"],
    ["4", "DH.2", "DR", "When making a bar graph, what must you include on the axes?", ["Just numbers", "Labels telling what the data represents", "Your name only"], 1, "Appropriately labels axes and gives graphs a title.", "", "MT.4.DH.DR.2", "Mastery"],
    ["4", "DH.1", "DC", "What is a questionnaire used for?", ["To measure length", "To collect data from many people", "To draw shapes"], 1, "Collects data through interviews and questionnaires.", "", "MT.4.DH.DC.2", "Practice"],
    ["4", "DH.3", "DI", "A table shows books read: Sam=5, Lisa=8, Tom=5. Who read the MOST books?", ["Sam", "Lisa", "Tom"], 1, "Interprets data to draw simple conclusions (most/least).", "", "MT.4.DH.DI.3", "Practice"],
    ["4", "DH.3", "DI", "Data Set: 1, 2, 2, 3, 4. What is the MODE?", ["1", "2", "3"], 1, "Interprets data to identify the most frequent value.", "", "MT.4.DH.DI.1", "Mastery"],
    ["4", "DH.3", "DI", "If a table shows Monday: 5, Tuesday: 8, Wednesday: 5. What is the mode?", ["8", "5", "6"], 1, "Identifies the mode (most frequent) in a small data set.", "", "MT.4.DH.DI.1", "Mastery"],
    ["4", "GT.1", "PL", "Which geometric figure has NO endpoints and goes on forever in both directions?", ["Line Segment", "Ray", "Line"], 2, "Distinguishes between lines, rays, and segments.", "", "MT.4.GT.PL.1", "Practice"],
    ["4", "GT.1", "PL", "Which geometric figure has one endpoint and extends infinitely in one direction?", ["Line Segment", "Ray", "Line"], 1, "Distinguishes between lines, rays, and segments.", "", "MT.4.GT.PL.1", "Practice"],
    ["4", "GT.2", "UA", "An angle that is exactly 90 degrees is called a...", ["Acute angle", "Right angle", "Obtuse angle"], 1, "Demonstrates/sketches a 90° angle as a quarter turn.", "", "MT.4.GT.UA.2", "Practice"],
    ["4", "GT.1", "PL", "What is a ray?", ["A line with two endpoints", "A line with one endpoint that goes on forever", "A line that goes on forever in both directions"], 1, "Distinguishes among points, line segments, rays, and lines.", "", "MT.4.GT.PL.1", "Mastery"],
    ["4", "GT.4", "PS", "The distance from the centre of a circle to the edge is called the...", ["Diameter", "Radius", "Circumference"], 1, "Names the parts of a circle (center, radius, diameter).", "", "MT.4.GT.PS.5", "Practice"],
    ["4", "GT.2", "UA", "An angle that is smaller than a right angle (90°) is called...", ["Obtuse", "Acute", "Reflex"], 1, "Compares angles to a quarter turn/right angle.", "", "MT.4.GT.UA.2", "Mastery"],
    ["4", "NS.2", "UN", "Which decimal is equivalent to 7/10?", ["0.07", "0.7", "7.0"], 1, "Represents decimals to tenths.", "", "MT.4.NS.UN.6", "Practice"],
    ["4", "NS.2", "UN", "Which decimal is equivalent to 3/10?", ["0.03", "0.3", "3.0"], 1, "Represents decimals to tenths.", "", "MT.4.NS.UN.6", "Practice"],
    ["4", "NS.4", "OS", "What is 124 ÷ 4?", ["30", "31", "32"], 1, "Divides 3-digit whole numbers by 1-digit whole numbers.", "", "MT.4.NS.OS.3", "Mastery"],
    ["4", "NS.1", "UN", "What is the place value of the digit 2 in 2 450?", ["Ones", "Tens", "Thousands"], 2, "Differentiates between place value and total value in numbers up to 10,000.", "", "MT.4.NS.UN.1", "Mastery"],
    ["4", "NS.1", "UN", "What is the place value of the digit 5 in 5 432?", ["Ones", "Tens", "Thousands"], 2, "Differentiates between place value and total value in numbers up to 10,000.", "", "MT.4.NS.UN.1", "Mastery"],
    ["4", "NS.6", "PR", "Which pair shows equivalent fractions?", ["1/2 and 2/3", "1/2 and 2/4", "1/3 and 2/3"], 1, "Generates pairs of equivalent fractions.", "", "MT.4.NS.PR.3", "Practice"],
    ["4", "NS.1", "NP", "Extend the pattern: 3, 6, 9, 12, ___?", ["13", "14", "15"], 2, "Extends whole number patterns obtained from counting forwards.", "", "MT.4.NS.NP.1", "Practice"],
    ["4", "NS.2", "UN", "Which decimal is equivalent to 9/10?", ["0.09", "0.9", "9.0"], 1, "Represents decimals to tenths.", "", "MT.4.NS.UN.6", "Practice"],
    ["4", "NS.2", "UN", "Which decimal is represented by 3 tenths?", ["0.03", "0.3", "3.0"], 1, "Represents decimals to tenths.", "", "MT.4.NS.UN.6", "Practice"],
    ["4", "NS.4", "OS", "What is 24 × 3?", ["62", "72", "82"], 1, "Multiplies 2-digit by 1-digit numbers.", "", "MT.4.NS.OS.3", "Mastery"],
    ["4", "UM.4", "MA", "A rectangle is 6 cm long and 2 cm wide. What is its area?", ["8 square cm", "12 square cm", "16 square cm"], 1, "Calculates area by multiplying length and width.", "", "MT.4.UM.MA.1", "Mastery"],
    ["4", "UM.4", "MA", "A rectangle is 5 cm long and 3 cm wide. What is its area?", ["15 square cm", "16 square cm", "8 square cm"], 0, "Calculates area by multiplying length and width (or counting unit squares).", "", "MT.4.UM.MA.1", "Mastery"],
    ["4", "UM.5", "UT", "How many minutes are in half an hour?", ["15 minutes", "30 minutes", "45 minutes"], 1, "Relates fractions of an hour to minutes.", "", "MT.4.UM.UT.1", "Practice"],
    ["4", "UM.3", "LM", "Convert 2 metres to centimetres.", ["20 cm", "200 cm", "2000 cm"], 1, "Converts larger units to smaller units (m to cm).", "", "MT.4.UM.LM.1", "Practice"],
    ["4", "UM.3", "MC", "How many millilitres are in 1 litre?", ["10 mL", "100 mL", "1000 mL"], 2, "Knows the relationship 1000 mL = 1 L.", "", "MT.4.UM.MC.2", "Mastery"],
    ["4", "UM.5", "UT", "How many minutes are in a quarter of an hour?", ["15 minutes", "30 minutes", "45 minutes"], 0, "Relates fractions of an hour to minutes.", "", "MT.4.UM.UT.1", "Practice"],
    ["4", "UM.7", "MW", "If a book costs $12.50 and a pen costs $2.50, what is the total cost?", ["$14.00", "$15.00", "$15.50"], 1, "Adds money amounts involving dollars and cents.", "", "MT.4.UM.MW.3", "Mastery"],
    ["4", "UM.4", "MA", "A square has sides of 4 cm. What is its area?", ["8 square cm", "12 square cm", "16 square cm"], 2, "Estimates/measures surface enclosed by plane shapes by counting unit squares.", "", "MT.4.UM.MA.1", "Mastery"],
    ["4", "UM.4", "MA", "If a rectangle covers 12 square centimetres on grid paper, what is its area?", ["12 cm", "12 square cm", "24 square cm"], 1, "Measures area by counting unit squares.", "", "MT.4.UM.MA.1", "Practice"],
    ["5", "DH.4", "DI", "Find the MEDIAN of this data set: 1, 3, 5, 7, 9.", ["3", "5", "7"], 1, "Determines the median (middle value) of a simple data set.", "", "MT.5.DH.DI.3", "Mastery"],
    ["5", "DH.4", "DI", "Find the median of this data set: 2, 5, 7, 9, 12", ["5", "7", "9"], 1, "Determines the median of a simple data set.", "", "MT.5.DH.DI.3", "Mastery"],
    ["5", "DH.4", "DI", "Find the RANGE of this data set: 2, 5, 8, 10.", ["2", "8", "10"], 1, "Determines the range (difference between highest and lowest) of a simple data set.", "", "MT.5.DH.DI.3", "Mastery"],
    ["5", "DH.4", "DI", "Find the MODE of this data set: 2, 5, 5, 8, 9.", ["2", "5", "9"], 1, "Determines the mode (most frequent value) of a data set.", "", "MT.5.DH.DI.3", "Mastery"],
    ["5", "DH.4", "DI", "Find the MEDIAN of this ordered data set: 3, 6, 9, 12, 15.", ["6", "9", "12"], 1, "Determines the median (middle value) of a simple data set.", "", "MT.5.DH.DI.3", "Mastery"],
    ["5", "DH.2", "DR", "Which type of graph is BEST for showing how temperature changes over a week?", ["Pictograph", "Bar Graph", "Line Graph"], 2, "Selects line graphs for continuous data/change over time.", "", "MT.5.DH.DR.2", "Practice"],
    ["5", "DH.4", "DI", "Find the MEDIAN of this data set: 10, 20, 30, 40, 50.", ["20", "30", "40"], 1, "Determines the median (middle value) of a simple data set.", "", "MT.5.DH.DI.3", "Mastery"],
    ["5", "GT.4", "PS", "Which quadrilateral has TWO pairs of parallel sides?", ["Trapezium", "Parallelogram", "Kite"], 1, "Classifies quadrilaterals based on side properties.", "", "MT.5.GT.PS.3", "Practice"],
    ["5", "GT.4", "PS", "A quadrilateral with only one pair of parallel sides is called a...", ["Parallelogram", "Trapezium", "Rhombus"], 1, "Classifies quadrilaterals based on side properties.", "", "MT.5.GT.PS.3", "Practice"],
    ["5", "GT.3", "PS", "A closed figure bounded by straight sides is called a...", ["Circle", "Polygon", "Curve"], 1, "Describes a polygon as a closed figure bounded by straight sides.", "", "MT.5.GT.PS.2", "Practice"],
    ["5", "GT.2", "UA", "An angle that is greater than 90° but less than 180° is called...", ["Acute", "Obtuse", "Reflex"], 1, "Uses terms acute, obtuse, straight, and reflex to describe angles.", "", "MT.5.GT.UA.1", "Practice"],
    ["5", "GT.8", "DS", "In the first quadrant of a grid, if a point is at (3, 4), what does the 3 represent?", ["The vertical position (y-axis)", "The horizontal position (x-axis)", "The size of the shape"], 1, "Identifies and represents position in the first quadrant of the Cartesian Plane.", "", "MT.5.GT.DS.1", "Mastery"],
    ["5", "NS.4", "OS", "What is 1/3 + 1/3?", ["2/6", "2/3", "1/6"], 1, "Adds fractions with like denominators.", "", "MT.5.NS.OS.9", "Mastery"],
    ["5", "NS.4", "OS", "What is 1/2 + 1/4?", ["2/6", "3/4", "2/4"], 1, "Adds fractions with unlike denominators (one is a multiple of the other).", "", "MT.5.NS.OS.9", "Mastery"],
    ["5", "NS.3", "UN", "Order these decimals from smallest to largest: 0.5, 0.25, 0.75", ["0.5, 0.25, 0.75", "0.25, 0.5, 0.75", "0.75, 0.5, 0.25"], 1, "Compares and orders decimals to hundredths.", "", "MT.5.NS.UN.4", "Mastery"],
    ["5", "NS.3", "UN", "Order these decimals from smallest to largest: 0.1, 0.01, 0.11", ["0.1, 0.01, 0.11", "0.01, 0.1, 0.11", "0.11, 0.1, 0.01"], 1, "Compares and orders decimals to hundredths.", "", "MT.5.NS.UN.4", "Mastery"],
    ["5", "NS.1", "UN", "Which number is a MULTIPLE of 6?", ["12", "14", "16"], 0, "Classifies numbers as multiples.", "", "MT.5.NS.UN.2", "Practice"],
    ["5", "NS.7", "PR", "Convert 0.5 to a fraction.", ["1/5", "1/2", "5/100"], 1, "Demonstrates understanding of the relationship between decimal numbers and fractions.", "", "MT.5.NS.PR.2", "Mastery"],
    ["5", "NS.6", "OS", "What is 2.5 + 1.2?", ["3.6", "3.7", "4.7"], 1, "Adds decimal numbers to hundredths.", "", "MT.5.NS.OS.7", "Practice"],
    ["5", "NS.4", "OS", "What is 2/5 + 1/5?", ["3/10", "3/5", "2/5"], 1, "Adds fractions with like denominators.", "", "MT.5.NS.OS.9", "Mastery"],
    ["5", "NS.4", "OS", "What is 1/4 + 2/4?", ["3/8", "3/4", "2/4"], 1, "Adds fractions with like denominators.", "", "MT.5.NS.OS.9", "Practice"],
    ["5", "UM.3", "MC", "How many millilitres are in 1.5 litres?", ["15 mL", "150 mL", "1500 mL"], 2, "Converts larger units to smaller units (L to mL).", "", "MT.5.UM.MC.2", "Mastery"],
    ["5", "UM.3", "MC", "How many millilitres are in 2.5 litres?", ["25 mL", "250 mL", "2500 mL"], 2, "Converts larger units to smaller units (L to mL).", "", "MT.5.UM.MC.2", "Mastery"],
    ["5", "UM.5", "MA", "A square has an area of 36 square cm. How long is one side?", ["6 cm", "9 cm", "12 cm"], 0, "Uses knowledge of area to find side length.", "", "MT.5.UM.MA.2", "Mastery"],
    ["5", "UM.3", "LM", "Convert 2.5 kilometres to metres.", ["25 m", "250 m", "2500 m"], 2, "Converts larger units to smaller units using decimals.", "", "MT.5.UM.LM.2", "Mastery"],
    ["5", "UM.6", "UT", "A movie starts at 2:15 PM and ends at 4:00 PM. How long is the movie?", ["1 hour 45 mins", "2 hours 15 mins", "1 hour 15 mins"], 0, "Calculates elapsed time.", "", "MT.5.UM.UT.3", "Mastery"],
    ["5", "UM.3", "MM", "Convert 3.5 kilograms to grams.", ["35 g", "350 g", "3500 g"], 2, "Converts kg to g using decimal multiplication.", "", "MT.5.UM.MM.2", "Practice"],
    ["5", "UM.8", "MW", "What is profit?", ["Selling Price - Cost Price", "Cost Price - Selling Price", "Selling Price + Cost Price"], 0, "Understands the concept of profit in money transactions.", "", "MT.5.UM.MW.4", "Mastery"],
    ["5", "UM.3", "MC", "How many millilitres are in 0.5 litres?", ["5 mL", "50 mL", "500 mL"], 2, "Converts larger units to smaller units using fractional parts.", "", "MT.5.UM.MC.2", "Mastery"],
    ["5", "UM.3", "MC", "How many millilitres are in 1 litre?", ["10 mL", "100 mL", "1000 mL"], 2, "Converts between liters and milliliters.", "", "MT.5.UM.MC.2", "Mastery"],
    ["6", "DH.4", "DI", "If the MEAN of 4 numbers is 5, what is the SUM of those numbers?", ["9", "20", "1.25"], 1, "Uses understanding of mean to find total sum (Mean × Count = Sum).", "", "MT.6.DH.DI.3", "Mastery"],
    ["6", "DH.4", "DI", "If the mean of 3 numbers is 10, what is the sum of those numbers?", ["30", "13", "3.3"], 0, "Uses understanding of mean to find total sum (Mean × Count = Sum).", "", "MT.6.DH.DI.3", "Mastery"],
    ["6", "DH.2", "DR", "What is a two-way table used for?", ["To show data for only one group", "To organize data for two different categories at once", "To draw pictures"], 1, "Constructs two-way tables to organize raw data.", "", "MT.6.DH.DR.1", "Practice"],
    ["6", "DH.4", "DI", "If the MEAN of 4 numbers is 10, what is the SUM of those numbers?", ["14", "40", "2.5"], 1, "Uses understanding of mean to calculate total sum (Mean x Count).", "", "MT.6.DH.DI.3", "Mastery"],
    ["6", "DH.3", "DI", "Looking at a line graph of sales from Jan to Dec, the line goes UP steadily. What does this trend show?", ["Sales are decreasing", "Sales are increasing", "Sales stayed the same"], 1, "Identifies trends (increasing/decreasing) in data presentations.", "", "MT.6.DH.DI.2", "Mastery"],
    ["6", "DH.4", "DI", "If the MEAN of 5 numbers is 4, what is the SUM of those numbers?", ["9", "20", "1.25"], 1, "Uses understanding of mean to find total sum (Mean × Count = Sum).", "", "MT.6.DH.DI.3", "Mastery"],
    ["6", "GT.2", "UA", "How many degrees are in a full turn?", ["180°", "270°", "360°"], 2, "Recognizes that four quarter turns equal a whole turn (360°).", "", "MT.6.GT.UA.3", "Practice"],
    ["6", "GT.2", "UA", "An angle that is greater than 90° but less than 180° is called...", ["Acute", "Obtuse", "Reflex"], 1, "Classifies angles by size.", "", "MT.6.GT.UA.1", "Practice"],
    ["6", "GT.6", "DS", "If you flip a shape over a line, this movement is called...", ["Translation", "Rotation", "Reflection"], 2, "Identifies and represents reflection in the first quadrant.", "", "MT.6.GT.DS.4", "Mastery"],
    ["6", "GT.3", "PS", "What is the most specific name for a triangle with three equal sides?", ["Scalene", "Isosceles", "Equilateral"], 2, "Classifies triangles based on linear properties (side lengths).", "", "MT.6.GT.PS.4", "Mastery"],
    ["6", "GT.6", "DS", "If you slide a shape across a grid without turning or flipping it, this movement is called...", ["Reflection", "Rotation", "Translation"], 2, "Identifies and represents translation in the first quadrant.", "", "MT.6.GT.DS.4", "Mastery"],
    ["6", "NS.8", "PR", "Convert 0.5 to a percentage.", ["5%", "50%", "500%"], 1, "Converts decimals to percentages.", "", "MT.6.NS.PR.1", "Mastery"],
    ["6", "NS.8", "PR", "Convert 0.75 to a percentage.", ["7.5%", "75%", "0.75%"], 1, "Converts decimals to percentages.", "", "MT.6.NS.PR.1", "Mastery"],
    ["6", "NS.6", "OS", "What is 1/3 + 1/6?", ["2/9", "1/2", "2/6"], 1, "Adds fractions with unlike denominators by finding common denominator.", "", "MT.6.NS.OS.8", "Mastery"],
    ["6", "NS.9", "PR", "Share $60 in the ratio 1:2.", ["$20 and $40", "$30 and $30", "$10 and $50"], 0, "Shares a quantity into two parts according to a given ratio.", "", "MT.6.NS.PR.5", "Mastery"],
    ["6", "NS.10", "NP", "Solve for n: n + 5 = 12", ["5", "7", "17"], 1, "Constructs and solves simple equations with unknown quantities.", "", "MT.6.NS.NP.3", "Practice"],
    ["6", "NS.2", "UN", "Which number is a PRIME number?", ["9", "15", "17"], 2, "Classifies types of whole numbers (prime/composite).", "", "MT.6.NS.UN.4", "Mastery"],
    ["6", "NS.8", "PR", "Convert 0.25 to a percentage.", ["2.5%", "25%", "250%"], 1, "Converts decimals to percentages.", "", "MT.6.NS.PR.1", "Mastery"],
    ["6", "NS.6", "OS", "What is 1/2 + 1/3? (Find common denominator)", ["2/5", "5/6", "1/6"], 1, "Adds fractions with unlike denominators.", "", "MT.6.NS.OS.8", "Mastery"],
    ["6", "UM.3", "LM", "Approximately how many centimetres are in 1 inch?", ["1.5 cm", "2.5 cm", "5.0 cm"], 1, "Uses approximate equivalence of 1 inch ≈ 2.5 cm.", "", "MT.6.UM.LM.3", "Practice"],
    ["6", "UM.3", "LM", "Convert 3.5 metres to centimetres.", ["35 cm", "350 cm", "3500 cm"], 1, "Converts larger units to smaller units (m to cm).", "", "MT.6.UM.LM.2", "Practice"],
    ["6", "UM.6", "UT", "Calculate the elapsed time between 08:30 and 11:15.", ["2 hours 45 mins", "3 hours 15 mins", "2 hours 15 mins"], 0, "Measures and calculates elapsed time accurately.", "", "MT.6.UM.UT.2", "Mastery"],
    ["6", "UM.5", "MA", "A compound shape is made of two rectangles. Rectangle A is 10 sq cm and Rectangle B is 5 sq cm. What is the total area?", ["15 sq cm", "50 sq cm", "2 sq cm"], 0, "Determines total area of compound shapes.", "", "MT.6.UM.MA.2", "Practice"],
    ["6", "UM.3", "MC", "Approximately how many litres are in 1 US gallon?", ["2.5 L", "3.8 L", "5.0 L"], 1, "Uses approximate equivalence of 1 gallon ≈ 3.8 litres.", "", "MT.6.UM.MC.3", "Practice"],
    ["6", "UM.8", "MW", "If an item costs $100 and is sold for $120, what is the profit percentage?", ["10%", "20%", "25%"], 1, "Applies concepts of profit and percentage to money transactions.", "", "MT.6.UM.MW.4", "Mastery"],
    ["6", "UM.3", "LM", "Convert 2.5 metres to centimetres.", ["25 cm", "250 cm", "2500 cm"], 1, "Converts larger units to smaller units (m to cm).", "", "MT.6.UM.LM.2", "Practice"],
    ["K", "DH.2", "DC", "To find out how many students like blue, what should we do?", ["Guess", "Ask each student", "Look outside"], 1, "Collects data through observation/interviews.", "", "MT.K.DH.DC.1", "Practice"],
    ["K", "DH.2", "DR", "To show how many students like red, we use a red block 🟥 for each student. If we have 4 red blocks, how many students like red?", ["2", "4", "6"], 1, "Uses concrete objects to represent data points.", "", "MT.K.DH.DR.2", "Practice"],
    ["K", "DH.2", "DC", "We want to know which colour ball is most popular in class. How should we collect this data?", ["Guess the answer", "Ask each student their favorite color", "Look at the sky"], 1, "Uses observation/interviews to collect simple data sets.", "", "MT.K.DH.DC.1", "Practice"],
    ["K", "DH.2", "DR", "If we use a red block 🟥 to represent one student who likes apples, and we have 3 red blocks, how many students like apples?", ["1", "3", "5"], 1, "Uses concrete objects to represent data points.", "", "MT.K.DH.DR.2", "Practice"],
    ["K", "DH.2", "DI", "Look at our chart: 5 students like dogs 🐶 and 2 students like cats 🐱. Which statement is true?", ["More students like cats", "The same number like both", "More students like dogs"], 2, "Uses comparative language (more than) to describe data.", "", "MT.K.DH.DI.2", "Mastery"],
    ["K", "DH.2", "DC", "To find out how many students have blue eyes, what should we do?", ["Guess", "Count the students with blue eyes", "Look at the sky"], 1, "Determines the number of objects in given data sets through counting.", "", "MT.K.DH.DC.2", "Practice"],
    ["K", "GT.1", "PS", "Which shape is a triangle?", ["○", "□", "△"], 2, "Identifies triangles by name.", "", "MT.K.GT.PS.1", "Practice"],
    ["K", "GT.1", "SS", "Which solid can you stack on another just like it, face to face, to build a tall tower?", ["Sphere", "Cube", "Cone"], 1, "Describes attributes of solid shapes using terms like 'flat' and 'stack'.", "", "MT.K.GT.SS.1", "Mastery"],
    ["K", "GT.1", "PS", "Which of these shapes is a circle?", ["△", "□", "○"], 2, "Identifies circles by name among other basic plane shapes.", "", "MT.K.GT.PS.1", "Practice"],
    ["K", "GT.1", "SS", "Which solid shape can roll easily but cannot stack flat?", ["Cube", "Sphere", "Cuboid"], 1, "Describes attributes of solid shapes using terms like 'roll' and 'stack'.", "", "MT.K.GT.SS.1", "Mastery"],
    ["K", "GT.3", "DS", "A bird flies higher than the top of a tree. It is ___ the tree.", ["under", "inside", "above"], 2, "Uses positional language (above/below) to describe relative position.", "", "MT.K.GT.DS.1", "Practice"],
    ["K", "GT.1", "SS", "Which solid shape can roll and has no flat faces?", ["Cube", "Cylinder", "Sphere"], 2, "Describes attributes of solid shapes using terms like 'roll' and 'flat'.", "", "MT.K.GT.SS.1", "Mastery"],
    ["K", "NS.1", "UN", "Count the stars: ⭐⭐⭐⭐. How many are there?", ["3", "4", "5"], 1, "Counts objects in a set up to 12.", "", "MT.K.NS.UN.1", "Practice"],
    ["K", "NS.1", "NP", "What number comes BEFORE 5?", ["4", "6", "7"], 0, "Names the number that comes before a given number.", "", "MT.K.NS.NP.3", "Practice"],
    ["K", "NS.1", "UN", "Look at the set of stars: ⭐⭐⭐⭐⭐. How many stars are there?", ["4", "5", "6"], 1, "Counts the number of objects in a set up to 12.", "", "MT.K.NS.UN.1", "Practice"],
    ["K", "NS.1", "UN", "Set A has 3 apples. Set B has 5 apples. Which set has MORE apples?", ["Set A", "Set B", "They are equal"], 1, "Compares the number of objects in two sets using 'more than'.", "", "MT.K.NS.UN.6", "Mastery"],
    ["K", "NS.5", "OS", "If you have 2 blocks and add 3 more blocks, how many blocks do you have?", ["4", "5", "6"], 1, "Uses objects to add two numbers with totals up to 9.", "", "MT.K.NS.OS.3", "Practice"],
    ["K", "NS.1", "NP", "What number comes AFTER 7?", ["6", "8", "9"], 1, "Names the number that comes after a given number.", "", "MT.K.NS.NP.3", "Practice"],
    ["K", "NS.1", "UN", "In a line of 5 children, who is in the THIRD position?", ["The first child", "The middle child", "The last child"], 1, "Uses ordinal terms (first, second, third) to describe position.", "", "MT.K.NS.UN.10", "Mastery"],
    ["K", "NS.1", "UN", "Look at the set of balls: ⚽⚽⚽⚽⚽⚽. How many balls are there?", ["5", "6", "7"], 1, "Counts the number of objects in a set up to 12.", "", "MT.K.NS.UN.1", "Practice"],
    ["K", "UM.1", "LM", "Which pencil is shorter? Pencil A is long. Pencil B is short.", ["Pencil A", "Pencil B", "They are equal"], 1, "Compares lengths using 'shorter than'.", "", "MT.K.UM.LM.1", "Practice"],
    ["K", "UM.1", "MM", "Which object is lighter? A pencil or a textbook?", ["Pencil", "Textbook", "They are equal"], 0, "Compares mass using phrases like 'lighter than'.", "", "MT.K.UM.MM.2", "Practice"],
    ["K", "UM.1", "LM", "Which pencil is longer? Pencil A is short. Pencil B is long.", ["Pencil A", "Pencil B", "They are the same"], 1, "Compares lengths using phrases like 'longer than'.", "", "MT.K.UM.LM.1", "Practice"],
    ["K", "UM.1", "MC", "Bucket A holds 5 cups of water. Bucket B holds 2 cups of water. Which bucket holds more?", ["Bucket A", "Bucket B", "They hold the same"], 0, "Compares capacity using phrases like 'holds more than'.", "", "MT.K.UM.MC.1", "Practice"],
    ["K", "UM.1", "MM", "A feather is _______ than a rock.", ["heavier", "lighter", "the same mass"], 1, "Compares mass using phrases like 'lighter than'.", "", "MT.K.UM.MM.1", "Practice"],
    ["K", "UM.3", "UT", "The big hand is on 12 and the little hand is on 3. What time is it?", ["3:00", "12:03", "3:30"], 0, "Tells time on the hour.", "", "MT.K.UM.UT.5", "Practice"],
    ["K", "UM.4", "MW", "Which EC coin is worth half of 10 cents?", ["10-cent coin", "5-cent coin", "1-dollar coin"], 1, "Two 5-cent coins make 10 cents.", "", "MT.K.UM.MW.1", "Practice"],
    ["K", "UM.1", "MM", "Which object is heavier? A feather or a rock?", ["Feather", "Rock", "They are equal"], 1, "Compares mass using phrases like 'heavier than'.", "", "MT.K.UM.MM.1", "Practice"]
  ].map(([grade, code, sub, prompt, choices, key, explain, visual, sourceRef, level], index) => ({
    grade, strand: code.split('.')[0], standard: 'MT.' + grade + '.CS.' + code,
    sub, id: 'practice-20261231-' + index,
    make: rng => MM.q(rng, {prompt, correct: choices[key], wrong: choices, explain, visual, meta: {sourceRef, level}})
  }));

  // ---------- picking questions ----------
  // Light adaptivity: standards the pupil has found harder (or never tried) come up a little more often.
  function weight(gen, stats, used) {
    const s = stats && stats[gen.standard];
    let w = !s || s.total < 3 ? 2 : 1 + 2 * (1 - s.right / s.total);
    return w / (1 + 2 * (used[gen.id] || 0));
  }
  function weightedPick(rng, pool, stats, used) {
    const ws = pool.map((g) => weight(g, stats, used)), total = ws.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  // strand: 'NS' | 'UM' | 'GT' | 'DH' | 'MIX'
  MM.makeQuiz = function (grade, strand, n, rng, stats, generatorId) {
    n = n || 10; rng = rng || Math.random;
    const all = MM.GENERATORS.filter((g) => g.grade === String(grade) && (!generatorId || g.id === generatorId));
    const strands = strand === 'MIX' ? shuffle(rng, MM.STRAND_ORDER.filter((s) => all.some((g) => g.strand === s))) : [strand];
    const extra = !generatorId && n === 10
      ? practice.filter(g => g.grade === String(grade) && strands.includes(g.strand)) : [];
    const slots = new Set(extra.length ? shuffle(rng, Array.from({length: n}, (_, i) => i)).slice(0, 3) : []);
    const out = [], seen = new Set(), used = {};
    let guard = 0;
    while (out.length < n && guard++ < n * 40) {
      const s = strands[out.length % strands.length], pool = all.filter((g) => g.strand === s);
      if (!pool.length) break;
      const fixed = slots.has(out.length) ? extra.filter(g => g.strand === s && !used[g.id]) : [];
      const gen = weightedPick(rng, fixed.length ? fixed : pool, stats, used), item = gen.make(rng), key = item.prompt + '|' + item.visual + '|' + item.choices.slice().sort().join(',');
      if (seen.has(key)) { used[gen.id] = (used[gen.id] || 0) + 0.5; continue; }
      seen.add(key); used[gen.id] = (used[gen.id] || 0) + 1;
      out.push(Object.assign({}, item, { gid: gen.id, standard: gen.standard, sub: gen.sub, strand: gen.strand, grade: gen.grade }));
    }
    return out;
  };

  MM.starsFor = (score, outOf) => { const p = score / outOf; return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0; };
})(typeof window !== 'undefined' ? window : globalThis);

