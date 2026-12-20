'use strict';

const waterReports = {
  'WASP-39 b': {
    observation:'JWST’s NIRISS observed multiple water absorption bands during transit.',
    sources:[['Water vapor source', 'https://science.nasa.gov/missions/webb/nasas-webb-reveals-an-exoplanet-atmosphere-as-never-before/']],
  },
  'GJ 9827 d': {
    observation:'Hubble detected water absorption during transit. Follow-up JWST observations support a water-rich atmosphere.',
    sources:[['Water vapor source', 'https://science.nasa.gov/missions/hubble/nasas-hubble-finds-water-vapor-in-small-exoplanets-atmosphere/']],
  },
  'WASP-96 b': {
    observation:'JWST’s NIRISS measured several water absorption bands in the near-infrared transit spectrum.',
    sources:[['Water vapor source', 'https://science.nasa.gov/asset/webb/exoplanet-wasp-96-b-niriss-transmission-spectrum/']],
  },
  'HAT-P-11 b': {
    observation:'The transit spectrum shows water vapor absorption near 1.4 microns.',
    sources:[['Water vapor source', 'https://doi.org/10.1038/nature13785']],
  },
  'HD 189733 b': {
    observation:'Hubble’s Wide Field Camera 3 measured water absorption in the near-infrared transit spectrum.',
    sources:[['Water vapor source', 'https://science.nasa.gov/missions/hubble/hubble-finds-three-surprisingly-dry-exoplanets/']],
  },
  'HD 209458 b': {
    observation:'Hubble’s Wide Field Camera 3 measured water absorption in the near-infrared transit spectrum.',
    sources:[['Water vapor source', 'https://science.nasa.gov/missions/hubble/hubble-finds-three-surprisingly-dry-exoplanets/']],
  },
  'WASP-12 b': {
    observation:'A follow-up analysis of the transit spectrum found strong evidence for water vapor absorption.',
    sources:[['Water vapor source', 'https://doi.org/10.1088/0004-637X/814/1/66']],
  },
  'WASP-107 b': {
    observation:'Hubble measured water absorption in the transit spectrum despite high-altitude clouds.',
    sources:[['Water vapor source', 'https://doi.org/10.3847/2041-8213/aabfce']],
  },
  'WASP-121 b': {
    observation:'Gemini South’s IGRINS instrument tracked water and carbon monoxide absorption over three transits. The two signals shifted differently as the planet crossed its star.',
    sources:[['Wardenier et al. (2024)', 'https://doi.org/10.1088/1538-3873/ad5c9f']],
  },
  'WASP-166 b': {
    observation:'JWST’s NIRISS and NIRSpec measured the transit spectrum from 0.85 to 5.17 microns. The analysis identified water vapor and carbon dioxide, with NIRISS providing the strongest constraints on water.',
    sources:[['Mayo et al. (2025)', 'https://doi.org/10.3847/1538-3881/adda2e']],
  },
  'WASP-17 b': {
    observation:'JWST’s NIRISS recorded multiple water absorption bands during one transit. Three independent reductions of the same observation agreed, narrowing the range of possible water abundances.',
    sources:[['Louie et al. (2025)', 'https://doi.org/10.3847/1538-3881/ad9688']],
  },
  'WASP-43 b': {
    observation:'Four Gemini South transits yielded a water signal with a signal-to-noise ratio of 3.51. Independent JWST MIRI measurements over a full orbit detected water vapor on both the day and night sides.',
    sources:[['Bartelt et al. (2025)', 'https://doi.org/10.3847/1538-3881/ad9b95'],
      ['JWST orbital observations', 'https://doi.org/10.1038/s41550-024-02230-x']],
  },
  'WASP-52 b': {
    observation:'JWST’s NIRISS recorded two crossings of dark spots on the star during transit. The researchers modeled stellar activity alongside the planet’s atmosphere and identified water vapor and helium absorption.',
    sources:[['Fournier-Tondreau et al. (2025)', 'https://doi.org/10.1093/mnras/staf489']],
  },
  'HD 149026 b': {
    observation:'CARMENES found evidence for water vapor during transit with a signal-to-noise ratio near 4.8. The unexpected redshift remains uncertain. JWST independently measured water absorption in the planet’s thermal emission.',
    sources:[['Rafi et al. (2024)', 'https://doi.org/10.3847/1538-3881/ad5be9'],
      ['JWST thermal spectrum', 'https://doi.org/10.1038/s41586-023-05984-y']],
  },
  'WD 0806-661 b': {
    observation:'JWST’s MIRI measured infrared light from this cold companion to a white dwarf. The 5–12 micron spectrum shows absorption by water vapor, ammonia and methane.',
    sources:[['Voyer et al. (2025)', 'https://doi.org/10.3847/2041-8213/adbd46']],
  },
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

const lofarSurvey = 'https://doi.org/10.1051/0004-6361/202554317';
const radioBursts = new Map([
  ['GJ 896 A', {
    level:'verified',
    companion:'GJ 896 B',
    measured:'On 27 September 2019, LOFAR recorded burst B14 in its 120–168 MHz survey. The researchers associate it with GJ 896 B (BD+19 5116B), the companion to planet host GJ 896 A.',
    interpretation:'The burst showed no measurable drift in frequency. It provides evidence of radio activity on the companion star. The study does not link it to planet GJ 896 A b.',
    sources:[['Konijn et al. (2025), Table 1 and Fig. 3', lofarSurvey],
      ['SIMBAD · GJ 896 B', 'https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=GJ+896+B']],
  }],
  ['HD 147379', {
    level:'verified',
    companion:'HD 147379 B',
    measured:'On 2 June 2019, LOFAR recorded burst B15 in its 120–168 MHz survey. The researchers associate it with HD 147379 B (GJ 617 B), the companion to the planet host.',
    interpretation:'The burst showed no measurable drift in frequency. The observation traces activity on the companion and does not establish a radio signal from planet HD 147379 b.',
    sources:[['Konijn et al. (2025), Table 1 and Fig. 3', lofarSurvey],
      ['System and companion names', 'https://www.exoplanet.eu/catalog/hd_147379_ab--6692/']],
  }],
  ['GJ 687', {
    level:'verified',
    measured:'On 18 April 2022, LOFAR detected a circularly polarized burst near 150 MHz. Konijn et al. list this same event as B17 under the name BD+68 946.',
    interpretation:'The burst resembles radio emission from Jupiter. A magnetic interaction between the star and a planet could contribute, but the observation does not identify the emitter.',
    sources:[['Tasse et al. (2026)', 'https://doi.org/10.1038/s41550-025-02757-7'],
      ['Konijn et al. (2025), Table 1 and Fig. 3', lofarSurvey]],
  }],
  ['AU Mic', {
    level:'verified',
    measured:'The Australia Telescope Compact Array (ATCA) recorded five burst types at 1.1–3.1 GHz. In a separate seven-day campaign, the Very Large Array recorded 16 flares at 12–18 GHz and ATCA recorded three at 16–25 GHz. One burst lasted just 30 seconds.',
    interpretation:'The lower-frequency bursts repeat with stellar rotation, suggesting beamed emission near the magnetic poles. The higher-frequency flares trace electrons accelerated in the star’s magnetic loops.',
    sources:[['Bloot et al. (2024)', 'https://doi.org/10.1051/0004-6361/202348065'],
      ['Tristan et al. (2025)', 'https://doi.org/10.3847/1538-4357/adc565']],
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
    observation:'JWST’s NIRISS and NIRSpec instruments recorded the spectrum of K2-18 b during transit. Two analyses of those data found methane. They disagreed about carbon dioxide. Atmospheric models can explain the methane without life.',
    observationSources:[
      ['Madhusudhan et al. (2023)', 'https://doi.org/10.3847/2041-8213/acf577'],
      ['Schmidt et al. (2025)', 'https://doi.org/10.3847/1538-3881/ae019a'],
    ],
    report:'https://doi.org/10.3847/2041-8213/adc1c8',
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
