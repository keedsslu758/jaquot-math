/* Curriculum metadata for the OECS Primary Grades' Learning Standards: Mathematics.
   Strand / sub-strand / grade grid follows Table 1 of the standards document. */
(function (root) {
  'use strict';
  const MM = (root.MM = root.MM || {});

  MM.STRANDS = {
    NS: { code: 'NS', name: 'Number Sense', short: 'Numbers', icon: '🔢', color: 'orange',
          blurb: 'Counting, adding, taking away, sharing and fractions.' },
    UM: { code: 'UM', name: 'Understanding Measurement', short: 'Measuring', icon: '📏', color: 'teal',
          blurb: 'Length, mass, capacity, time and money.' },
    GT: { code: 'GT', name: 'Geometric Thinking', short: 'Shapes', icon: '🔷', color: 'purple',
          blurb: 'Shapes, lines, angles, patterns and position.' },
    DH: { code: 'DH', name: 'Data Handling', short: 'Data', icon: '📊', color: 'blue',
          blurb: 'Reading tables and graphs, and finding the mode, median and range.' }
  };
  MM.STRAND_ORDER = ['NS', 'UM', 'GT', 'DH'];

  // sub-strand code -> { name, strand }
  MM.SUBSTRANDS = {
    UN: { name: 'Understanding Numbers', strand: 'NS' },
    OS: { name: 'Operational Sense', strand: 'NS' },
    PR: { name: 'Proportional Reasoning', strand: 'NS' },
    NP: { name: 'Number Patterns', strand: 'NS' },
    LM: { name: 'Linear Measurement', strand: 'UM' },
    MA: { name: 'Measuring Area', strand: 'UM' },
    MC: { name: 'Measuring Capacity', strand: 'UM' },
    MM: { name: 'Measuring Mass', strand: 'UM' },
    UT: { name: 'Understanding Time', strand: 'UM' },
    MW: { name: 'Money Works', strand: 'UM' },
    PL: { name: 'Points and Lines', strand: 'GT' },
    UA: { name: 'Understanding Angles', strand: 'GT' },
    PS: { name: 'Plane Shapes', strand: 'GT' },
    SS: { name: 'Solid Shapes', strand: 'GT' },
    DS: { name: 'Directional Sense', strand: 'GT' },
    DC: { name: 'Data Collection', strand: 'DH' },
    DR: { name: 'Data Representation', strand: 'DH' },
    DI: { name: 'Data Interpretation', strand: 'DH' }
  };

  // Typical ages: K = 5, Grade 6 = 11-12
  MM.GRADES = [
    { id: 'K', label: 'Kindergarten', short: 'K', age: '5' },
    { id: '1', label: 'Grade 1', short: '1', age: '6' },
    { id: '2', label: 'Grade 2', short: '2', age: '7' },
    { id: '3', label: 'Grade 3', short: '3', age: '8' },
    { id: '4', label: 'Grade 4', short: '4', age: '9' },
    { id: '5', label: 'Grade 5', short: '5', age: '10' },
    { id: '6', label: 'Grade 6', short: '6', age: '11–12' }
  ];

  // Currency used in the Eastern Caribbean (see MT.K.CS.UM.4)
  MM.EC_COINS = [1, 2, 5, 10, 25, 100];      // cents ($1 coin = 100 cents)
  MM.EC_NOTES = [5, 10, 20, 50, 100];        // dollars

  MM.standardLabel = function (code) {
    const s = MM.STANDARDS && MM.STANDARDS[code];
    return s ? s.text : code;
  };
})(typeof window !== 'undefined' ? window : globalThis);
