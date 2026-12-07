// Exact Deterministic Biophysical Mathematical Prediction Model (ported 1:1 from predict.php)
import { MATERIALS, CELL_TYPES } from '../constants/theme';

export function runBiophysicalSimulation({
  name = 'Uptake Simulation Run',
  material = 'Gold (Au)',
  nanoparticle_type = 'Inorganic',
  size_nm = 45.0,
  charge_mv = 20.0,
  cell_type = 'HeLa',
  exposure_time = 6.0,
  concentration = 50.0,
}) {
  const size = Math.max(1.0, parseFloat(size_nm) || 45.0);
  const charge = parseFloat(charge_mv) || 0.0;
  const time = Math.max(0.5, parseFloat(exposure_time) || 6.0);
  const dose = Math.max(1.0, parseFloat(concentration) || 50.0);

  // 1. Particle Size Endocytic Peak Curve (Gaussian centered at 45 nm)
  const sizeFactor = 95.0 * Math.exp(-Math.pow(size - 45.0, 2) / (2 * Math.pow(18.0, 2)));

  // 2. Zeta Potential Electrostatic Attraction Factor
  const chargeFactor = 1.0 + charge / 120.0;

  // 3. Core Material Affinity Modifier
  const matObj = MATERIALS.find((m) => m.id === material || m.name === material);
  const matMod = matObj ? matObj.mod : 1.0;

  // 4. Target Cell Line Receptor Saturation Kinetics
  const cellObj = CELL_TYPES.find((c) => c.id === cell_type || c.name === cell_type);
  const cellMod = cellObj ? cellObj.mod : 1.0;

  // 5. Time Kinetics Saturation Factor (Michaelis-Menten style)
  const timeFactor = time / (time + 2.5);

  // Final Deterministic Predicted Cellular Uptake Percentage
  const rawUptake = sizeFactor * chargeFactor * matMod * cellMod * timeFactor;
  const predictedUptake = Math.round(Math.min(99.4, Math.max(5.0, rawUptake)) * 10) / 10;

  // Deterministic Cytotoxicity Index
  const rawToxicity =
    Math.pow(Math.abs(charge), 1.2) / 8.0 + (1.15 - matMod) * 25.0 + dose / 30.0;
  const predictedToxicity = Math.round(Math.min(95.0, Math.max(2.0, rawToxicity)) * 10) / 10;

  // Delivery Efficiency, Diffusion, Drug Release & Confidence Scores (matching predict.php)
  const deliveryScore =
    Math.round(predictedUptake * (1.0 - predictedToxicity / 220.0) * 10) / 10;
  const diffusionScore =
    Math.round(
      Math.min(98.5, Math.max(10.0, 100.0 - Math.pow(size, 0.6) * 4.5 + dose / 5.0)) * 10
    ) / 10;
  const releaseBase =
    material === 'Liposome' ? 14.5 : material === 'PLGA Polymer' ? 8.2 : 5.4;
  const drugReleaseRate = Math.round(releaseBase * (1.0 + dose / 150.0) * 10) / 10;

  // Deterministic confidence score (94.0 - 98.5%)
  const hashInput = `${material}|${nanoparticle_type}|${size}|${charge}|${cell_type}|${time}|${dose}`.toLowerCase();
  let hashAcc = 0;
  for (let i = 0; i < hashInput.length; i++) {
    hashAcc = (hashAcc * 31 + hashInput.charCodeAt(i)) % 256;
  }
  const confidenceScore = Math.round((94.0 + (hashAcc / 255.0) * 4.5) * 10) / 10;

  // Primary Cellular Internalisation Mechanism
  let mechanism = 'Macropinocytosis & Phagocytosis';
  if (size <= 25) {
    mechanism = 'Direct Membrane Translocation / Caveolae-Mediated';
  } else if (size <= 80) {
    mechanism = 'Clathrin-Mediated Endocytosis';
  } else if (size <= 150) {
    mechanism = 'Caveolae-Mediated Endocytosis';
  }

  const recommendation = `Deterministic Analysis: Core material ${material} with particle diameter ${size}nm exhibits high thermodynamic specificity for ${cell_type} cell lines. Zeta potential of ${charge}mV provides favorable electrostatic binding.`;

  // 22-point uptake curve across 10nm - 120nm
  const curvePoints = [];
  for (let s = 10; s <= 120; s += 5) {
    const sf = 95.0 * Math.exp(-Math.pow(s - 45.0, 2) / (2 * Math.pow(18.0, 2)));
    const u =
      Math.round(
        Math.min(99.4, Math.max(5.0, sf * chargeFactor * matMod * cellMod * timeFactor)) * 10
      ) / 10;
    curvePoints.push({ size: s, uptake: u, isCurrent: Math.abs(s - size) < 3 });
  }

  return {
    inputs: {
      name,
      material,
      nanoparticle_type,
      size_nm: size,
      charge_mv: charge,
      cell_type,
      exposure_time: time,
      concentration: dose,
    },
    predictedUptake,
    predictedToxicity,
    deliveryScore,
    diffusionScore,
    drugReleaseRate,
    confidenceScore,
    mechanism,
    recommendation,
    curvePoints,
    deterministicHash: `${hashAcc.toString(16).padStart(2, '0')}f8c2a9e1b4`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

// Client-Side NanoBot Intent Engine (ported 1:1 from assets/js/main.js)
export function resolveBotResponse(userMsg) {
  const msgLower = (userMsg || '').toLowerCase();
  if (msgLower.includes('size') || msgLower.includes('optimal') || msgLower.includes('diameter')) {
    return 'In thermodynamic receptor-mediated endocytosis models, 40nm to 50nm diameter nanoparticles exhibit optimal cellular wrapping enthalpy and maximum internalisation rates. Particles below 20nm diffuse out rapidly, while particles above 100nm experience kinetic steric hindrance.';
  } else if (msgLower.includes('charge') || msgLower.includes('zeta') || msgLower.includes('surface')) {
    return 'Cationic (positively charged, +15mV to +35mV) nanoparticles bind strongly to negatively charged sialic acid and proteoglycans on cell membranes via electrostatic attraction, enhancing uptake by up to 45%, though higher charges (>+40mV) increase membrane lysis cytotoxicity.';
  } else if (msgLower.includes('pathway') || msgLower.includes('mechanism') || msgLower.includes('endocytosis')) {
    return 'Nanoparticle cellular entry operates through 4 distinct pathways: 1) Clathrin-mediated endocytosis (~50-100nm), 2) Caveolae-mediated endocytosis (~20-80nm, bypassing lysosomes), 3) Macropinocytosis (>200nm), and 4) Direct membrane translocation (very small charged dots).';
  } else if (msgLower.includes('toxic') || msgLower.includes('viability') || msgLower.includes('cytotoxicity')) {
    return 'Cytotoxicity is directly correlated with reactive oxygen species (ROS) generation, core material dissolution (e.g. unpassivated Quantum Dots or Zinc Oxide), and high positive zeta potential. Gold and PLGA exhibit low toxicity indices under 15%.';
  } else if (msgLower.includes('hela') || msgLower.includes('cancer') || msgLower.includes('cell')) {
    return 'Cancerous cell lines such as HeLa and MDA-MB-231 feature overexpressed EGFR and transferrin receptors, exhibiting 30-60% higher baseline uptake rates compared to normal non-cancerous somatic cells (e.g. HEK293).';
  }
  return `NanoBot Analysis: Based on biophysical nanomedicine models for "${userMsg.trim()}", maintaining a 40–50nm diameter and moderate zeta potential (+15mV to +25mV) maximizes clathrin-mediated cellular internalization while keeping cytotoxicity below 15%.`;
}
