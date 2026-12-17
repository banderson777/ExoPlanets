'use strict';

const evidence = {
  'WASP-39 b': 'https://science.nasa.gov/missions/webb/nasas-webb-reveals-an-exoplanet-atmosphere-as-never-before/',
  'GJ 9827 d': 'https://science.nasa.gov/missions/hubble/nasas-hubble-finds-water-vapor-in-small-exoplanets-atmosphere/',
  'WASP-96 b': 'https://science.nasa.gov/asset/webb/exoplanet-wasp-96-b-niriss-transmission-spectrum/',
  'HAT-P-11 b': 'https://doi.org/10.1038/nature13785',
  'HD 189733 b': 'https://science.nasa.gov/missions/hubble/hubble-finds-three-surprisingly-dry-exoplanets/',
  'HD 209458 b': 'https://science.nasa.gov/missions/hubble/hubble-finds-three-surprisingly-dry-exoplanets/',
  'WASP-12 b': 'https://science.nasa.gov/missions/hubble/hubble-finds-three-surprisingly-dry-exoplanets/',
  'WASP-107 b': 'https://doi.org/10.3847/2041-8213/aabfce',
};
// Evidence describes the burst detection at system level, independent of its cause.
const radioStatus = {
  verified: 'Burst detected · Peer-reviewed study',
  preprint: 'Burst reported · Preprint',
  tentative: 'Tentative burst · Follow-up nondetection',
  reference: 'Solar System reference',
};
function matchesRadio(report, filter) {
  if (!filter) return true;
  if (!report || report.level === 'reference') return false;
  if (filter === 'reported') return true;
  // Preserve the scope of shared links created before evidence levels were added.
  if (filter === 'observed') return ['verified', 'preprint'].includes(report.level);
  return report.level === filter;
}

const radioBursts = new Map([
  ['GJ 687', {
    level:'verified',
    measured:'LOFAR detected a circularly polarized radio burst from GJ 687 during a survey near 150 MHz.',
    interpretation:'The burst resembles radio emission from Jupiter. A magnetic interaction between the star and a planet could contribute, but the observation does not identify the emitter.',
    sources:[['Tasse et al. (2026)', 'https://doi.org/10.1038/s41550-025-02757-7']],
  }],
  ['AU Mic', {
    level:'verified',
    measured:'The Australia Telescope Compact Array recorded five types of radio bursts during more than 250 hours of monitoring at 1.1–3.1 GHz.',
    interpretation:'Strong circular polarization and repetition with stellar rotation suggest beamed emission near the star’s magnetic poles.',
    sources:[['Bloot et al. (2024)', 'https://doi.org/10.1051/0004-6361/202348065']],
  }],
  ['Proxima Cen', {
    level:'verified',
    measured:'ASKAP recorded a series of coherent radio bursts during an optical flare on 2 May 2019. The observing band was centered on 888 MHz.',
    interpretation:'The long trailing burst resembled a solar type IV event. It suggests stellar activity that could affect nearby planets, but does not establish a mass ejection.',
    sources:[['Zic et al. (2020)', 'https://doi.org/10.3847/1538-4357/abca90']],
  }],
  ['eps Eri', {
    level:'verified',
    measured:'The Very Large Array recorded a 2–4 GHz pulse lasting a few minutes with up to 50% circular polarization.',
    interpretation:'A stellar radio flare could explain the pulse. The observation does not establish a planetary source.',
    sources:[['Bastian et al. (2018)', 'https://doi.org/10.3847/1538-4357/aab3cb']],
  }],
  ['bet Pic', {
    level:'preprint',
    measured:'MeerKAT recorded recurring bursts across 0.856–3.5 GHz in 2025–2026, with about 40–70% circular polarization.',
    interpretation:'A 2026 preprint attributes the bursts to auroral emission from β Pictoris b based on the radio position and polarization.',
    sources:[['Preprint and light curves', 'https://arxiv.org/abs/2609.16720']],
  }],
  ['YZ Cet', {
    level:'verified',
    measured:'The Very Large Array detected coherent bursts at 2–4 GHz from the YZ Ceti system.',
    interpretation:'Two burst timings are consistent with a magnetic interaction involving YZ Ceti b. Intrinsic stellar activity is also possible.',
    sources:[['Pineda & Villadsen (2023)', 'https://doi.org/10.1038/s41550-023-01914-0']],
  }],
  ['tau Boo', {
    level:'tentative',
    measured:'LOFAR reported a tentative polarized burst at 14–21 MHz. Follow-up observations at 15–40 MHz did not recover it.',
    interpretation:'The original team proposed a planetary auroral source. The source remains uncertain.',
    sources:[['Original report', 'https://doi.org/10.1051/0004-6361/201937201'], ['Follow-up study', 'https://doi.org/10.1051/0004-6361/202452868']],
  }],
  ['Sol', {
    level:'reference',
    measured:'Juno Waves measured electric and magnetic wave spectra over time near Jupiter.',
    interpretation:'The calibrated archive includes auroral radio emission and local plasma waves.',
    sources:[['Download Juno Waves data', 'https://doi.org/10.17189/1520498']],
  }],
]);

const biosignatureReports = {
  'K2-18 b': {
    molecules:'Dimethyl sulfide (DMS) and dimethyl disulfide (DMDS)',
    report:'https://arxiv.org/abs/2504.12267',
    review:'https://doi.org/10.1051/0004-6361/202555580',
  },
};
const selectedMoons = {
  Mercury: [],
  Venus: [],
  Earth: [['Moon', 'Confirmed · no habitability candidate designation', 'https://science.nasa.gov/moon/']],
  Mars: [
    ['Phobos', 'Confirmed · no habitability candidate designation', 'https://science.nasa.gov/mars/moons/phobos/'],
    ['Deimos', 'Confirmed · no habitability candidate designation', 'https://science.nasa.gov/mars/moons/deimos/'],
  ],
  Jupiter: [['Europa', 'Confirmed · habitability target because of its likely subsurface ocean', 'https://science.nasa.gov/jupiter/moons/europa/']],
  Saturn: [
    ['Enceladus', 'Confirmed · habitability target with an ocean that feeds water-rich plumes', 'https://science.nasa.gov/saturn/moons/enceladus/'],
    ['Titan', 'Confirmed · astrobiology target with complex organic chemistry', 'https://science.nasa.gov/saturn/moons/titan/'],
  ],
  'Kepler-1625 b': [['Kepler-1625 b-i', 'Disputed candidate · habitability unknown', 'https://www.nature.com/articles/s41550-025-02547-1']],
  'Kepler-1708 b': [['Kepler-1708 b-i', 'Disputed candidate · habitability unknown', 'https://www.nature.com/articles/s41550-021-01539-1']],
};
