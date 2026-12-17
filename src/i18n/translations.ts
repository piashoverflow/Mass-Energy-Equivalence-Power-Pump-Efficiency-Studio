export type Language = 'bn' | 'en';
export type ModuleId = 'mass-energy' | 'power' | 'efficiency';

export interface Translations {
  appTitle: string;
  reset: string;
  play: string;
  pause: string;
  replay: string;
  tabs: {
    massEnergyShort: string;
    massEnergyFull: string;
    powerShort: string;
    powerFull: string;
    efficiencyShort: string;
    efficiencyFull: string;
  };
  sections: {
    controls: string;
    telemetry: string;
    equationCard: string;
    presets: string;
  };
  m1: {
    subtitle: string;
    massDefectLabel: string;
    unitMg: string;
    unitG: string;
    triggerFission: string;
    autoRepeat: string;
    simSpeed: string;
    clickHint: string;
    chamberTitle: string;
    comparatorTitle: string;
    phaseIdle: string;
    phaseApproach: string;
    phaseCompound: string;
    phaseFission: string;
    energyReleased: string;
    inJoules: string;
    inMegajoules: string;
    inKwh: string;
    coalEquivalent: string;
    coalMetricTons: string;
    coalKg: string;
    householdsPowered: string;
    householdsNote: string;
    nuclearVsCoal: string;
    ratioNote: string;
    formulaTitle: string;
    stepMass: string;
    stepSpeedOfLight: string;
    stepSubstitution: string;
    stepResult: string;
    presets: {
      sand: string;
      pinhead: string;
      paperclip: string;
      coin: string;
    };
    canvas: {
      slowNeutron: string;
      uranium: string;
      compound: string;
      barium: string;
      krypton: string;
      fastNeutrons: string;
      massDefectBurst: string;
      coalCarsLabel: string;
      homesLabel: string;
      nuclearDensity: string;
      coalDensity: string;
      energyRatio: string;
    };
  };
  m2: {
    subtitle: string;
    modeHoist: string;
    modeDrive: string;
    loadMass: string;
    liftHeight: string;
    timeA: string;
    timeB: string;
    pullForce: string;
    steadyVelocity: string;
    startRace: string;
    restartRace: string;
    identicalWorkLabel: string;
    identicalWorkSub: string;
    liftALabel: string;
    liftBLabel: string;
    fastUnit: string;
    slowUnit: string;
    powerRatioLabel: string;
    powerOutput: string;
    watts: string;
    kilowatts: string;
    horsepower: string;
    workPerSecond: string;
    distanceCovered: string;
    elapsedTime: string;
    dimensionTitle: string;
    dimensionExplain: string;
    hpConversion: string;
    stepWork: string;
    stepPowerA: string;
    stepPowerB: string;
    stepPowerDrive: string;
    finished: string;
    lifting: string;
    ready: string;
    presets: {
      elevator: string;
      crane: string;
      stairClimb: string;
      tractor: string;
      locomotive: string;
    };
    canvas: {
      towerA: string;
      towerB: string;
      heightAxis: string;
      workDone: string;
      appliedForce: string;
      resistiveForce: string;
      velocityVec: string;
      steadyState: string;
    };
  };
  m3: {
    subtitle: string;
    solverModeLabel: string;
    modeCalcEta: string;
    modeFindPower: string;
    ratedPower: string;
    waterVolume: string;
    wellDepth: string;
    roofHeight: string;
    totalLiftHeight: string;
    pumpingTime: string;
    targetEfficiency: string;
    includeExitKE: string;
    exitVelocity: string;
    unitKw: string;
    unitHp: string;
    unitMin: string;
    unitSec: string;
    efficiencyGauge: string;
    requiredPowerGauge: string;
    usefulShare: string;
    wastedShare: string;
    overloadTitle: string;
    overloadDesc: string;
    waterMassLabel: string;
    usefulWorkLabel: string;
    effectivePowerLabel: string;
    inputPowerLabel: string;
    wastedEnergyLabel: string;
    totalInputEnergyLabel: string;
    kineticTermLabel: string;
    stepMass: string;
    stepWork: string;
    stepOutPower: string;
    stepEta: string;
    stepReqPower: string;
    presets: {
      homePump: string;
      deepWell: string;
      highRise: string;
    };
    canvas: {
      rooftopTank: string;
      riserPipe: string;
      motorUnit: string;
      undergroundWell: string;
      groundLevel: string;
      thermalLoss: string;
      inputEnergy: string;
      usefulWork: string;
      energySplitTitle: string;
      filled: string;
      waterDensityNote: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  bn: {
    appTitle: 'ভর-শক্তি সম্পর্ক, ক্ষমতা ও কর্মদক্ষতা স্টুডিও',
    reset: 'রিসেট',
    play: 'চালু',
    pause: 'বিরতি',
    replay: 'পুনরায় চালু',
    tabs: {
      massEnergyShort: 'মডিউল ১: ভর-শক্তি (E = mc²)',
      massEnergyFull: 'মডিউল ১: আইনস্টাইনের ভর-শক্তি সম্পর্ক (E = mc² ল্যাব)',
      powerShort: 'মডিউল ২: ক্ষমতা (P = W/t)',
      powerFull: 'মডিউল ২: ক্ষমতা ও ক্রিয়ার হার তুলনামূলক ল্যাব (P = W/t = Fv)',
      efficiencyShort: 'মডিউল ৩: কর্মদক্ষতা ও পাম্প (η)',
      efficiencyFull: 'মডিউল ৩: পাম্প ও মোটরের কর্মদক্ষতা ওয়ার্কবেঞ্চ (η)',
    },
    sections: {
      controls: 'নিয়ন্ত্রণ প্যানেল',
      telemetry: 'তাৎক্ষণিক পরিমাপ ও বিশ্লেষণ',
      equationCard: 'ধাপে ধাপে সমীকরণ প্রয়োগ',
      presets: 'দ্রুত উদাহরণ',
    },
    m1: {
      subtitle: 'নিউক্লিয়ার ফিশনে অতি সামান্য ভরত্রুটি (Δm) কীভাবে বিশাল শক্তিতে রূপান্তরিত হয় তা পর্যবেক্ষণ করুন।',
      massDefectLabel: 'রূপান্তরিত ভরত্রুটি (Δm)',
      unitMg: 'মিলিগ্রাম (mg)',
      unitG: 'গ্রাম (g)',
      triggerFission: 'ফিশন পালস চালু করুন',
      autoRepeat: 'স্বয়ংক্রিয় পুনরাবৃত্তি',
      simSpeed: 'অ্যানিমেশন গতি',
      clickHint: 'চেম্বারের U-235 নিউক্লিয়াসে ক্লিক করেও ফিশন ঘটাতে পারবেন',
      chamberTitle: 'ইন্টারেক্টিভ নিউক্লিয়ার ফিশন চেম্বার',
      comparatorTitle: 'বাস্তব জগতের শক্তির তুলনা',
      phaseIdle: 'প্রস্তুত অবস্থা',
      phaseApproach: 'ধীর নিউট্রন অগ্রসর হচ্ছে',
      phaseCompound: 'অস্থিতিশীল U-236 গঠন',
      phaseFission: 'ফিশন বিভাজন ও শক্তি বিকিরণ',
      energyReleased: 'মুক্ত শক্তির পরিমাণ (E)',
      inJoules: 'জুল (J)',
      inMegajoules: 'মেগাজুল / গিগাজুল',
      inKwh: 'কিলোওয়াট-ঘণ্টা (kWh)',
      coalEquivalent: 'সমতুল্য কয়লার ভর',
      coalMetricTons: 'মেট্রিক টন কয়লা',
      coalKg: 'কিলোগ্রাম (kg)',
      householdsPowered: 'বিদ্যুৎ সরবরাহযোগ্য পরিবার',
      householdsNote: 'প্রতি পরিবারে মাসিক 300 kWh হিসাবে',
      nuclearVsCoal: 'নিউক্লিয়ার বনাম রাসায়নিক দহন',
      ratioNote: 'প্রতি কেজিতে 300 কোটি গুণ বেশি শক্তি',
      formulaTitle: 'ভর-শক্তি সমীকরণ: E = Δm · c²',
      stepMass: 'ভরত্রুটি (SI এককে)',
      stepSpeedOfLight: 'আলোর বেগ (c)',
      stepSubstitution: 'মান বসানো',
      stepResult: 'প্রাপ্ত শক্তি',
      presets: {
        sand: '1 mg (বালুকণা)',
        pinhead: '10 mg (পিনের মাথা)',
        paperclip: '1 g (পেপারক্লিপ)',
        coin: '5 g (ধাতব মুদ্রা)',
      },
      canvas: {
        slowNeutron: 'ধীর নিউট্রন (n)',
        uranium: 'U-235 নিউক্লিয়াস',
        compound: 'অস্থিতিশীল U-236',
        barium: 'বেরিয়াম (Ba-141)',
        krypton: 'ক্রিপটন (Kr-92)',
        fastNeutrons: '৩টি দ্রুত নিউট্রন',
        massDefectBurst: 'ভরত্রুটি Δm → বিশুদ্ধ শক্তি E',
        coalCarsLabel: 'সমতুল্য কয়লা দহন (30 MJ/kg)',
        homesLabel: '১ মাসের বিদ্যুৎ (300 kWh/বাসা)',
        nuclearDensity: 'ভর-শক্তি রূপান্তর (c²)',
        coalDensity: 'কয়লা দহন শক্তি',
        energyRatio: '৩ × ১০⁹ গুণ বেশি',
      },
    },
    m2: {
      subtitle: 'কাজ (W) ও ক্ষমতার (P) পার্থক্য এবং সমবেগে ইঞ্জিনের ক্ষমতা P = Fv যাচাই করুন।',
      modeHoist: 'দ্বৈত হোইস্ট প্রতিযোগিতা',
      modeDrive: 'সমবেগে ইঞ্জিন (P = Fv)',
      loadMass: 'বস্তুর ভর (m)',
      liftHeight: 'উত্তোলন উচ্চতা (h)',
      timeA: 'যন্ত্র A-এর সময় (tₐ)',
      timeB: 'যন্ত্র B-এর সময় (tᵦ)',
      pullForce: 'প্রযুক্ত টান বল (F)',
      steadyVelocity: 'সমবেগ (v)',
      startRace: 'প্রতিযোগিতা শুরু',
      restartRace: 'পুনরায় শুরু',
      identicalWorkLabel: 'উভয় যন্ত্রের কৃতকাজ সমান (Wₐ = Wᵦ)',
      identicalWorkSub: 'একই ভর একই উচ্চতায় তোলায় কাজ অভিন্ন, কিন্তু কম সময়ে তোলায় ক্ষমতা বেশি।',
      liftALabel: 'লিফট A',
      liftBLabel: 'লিফট B',
      fastUnit: 'দ্রুত',
      slowUnit: 'ধীর',
      powerRatioLabel: 'ক্ষমতার অনুপাত (Pₐ : Pᵦ)',
      powerOutput: 'তাৎক্ষণিক যান্ত্রিক ক্ষমতা (P)',
      watts: 'ওয়াট (W)',
      kilowatts: 'কিলোওয়াট (kW)',
      horsepower: 'অশ্বক্ষমতা (HP)',
      workPerSecond: 'প্রতি সেকেন্ডে কৃতকাজ',
      distanceCovered: 'অতিক্রান্ত দূরত্ব',
      elapsedTime: 'অতিবাহিত সময়',
      dimensionTitle: 'ক্ষমতার মাত্রা ও একক',
      dimensionExplain: 'কাজের হারই ক্ষমতা: 1 W = 1 J/s',
      hpConversion: '1 HP = 746 W',
      stepWork: 'মোট কৃতকাজ (W = mgh)',
      stepPowerA: 'লিফট A-এর ক্ষমতা (Pₐ)',
      stepPowerB: 'লিফট B-এর ক্ষমতা (Pᵦ)',
      stepPowerDrive: 'সমবেগে ক্ষমতা (P = Fv)',
      finished: 'সম্পন্ন',
      lifting: 'উত্তোলন চলছে',
      ready: 'প্রস্তুত',
      presets: {
        elevator: 'লিফট তুলনা (120 kg, 20 m)',
        crane: 'ভারী ক্রেন (400 kg, 35 m)',
        stairClimb: 'সিঁড়ি বাওয়া (65 kg, 12 m)',
        tractor: 'ট্রাক্টর টান (2500 N, 6 m/s)',
        locomotive: 'ভারী ইঞ্জিন (8000 N, 18 m/s)',
      },
      canvas: {
        towerA: 'হোইস্ট A',
        towerB: 'হোইস্ট B',
        heightAxis: 'উচ্চতা (m)',
        workDone: 'কৃতকাজ W',
        appliedForce: 'টান বল F',
        resistiveForce: 'বাধাদানকারী বল f',
        velocityVec: 'সমবেগ v',
        steadyState: 'সমবেগ (a = 0, F = f)',
      },
    },
    m3: {
      subtitle: 'ভূগর্ভস্থ কুয়া থেকে ছাদের ট্যাংকে পানি উত্তোলনে মোটরের কর্মদক্ষতা ও শক্তির অপচয় বিশ্লেষণ করুন।',
      solverModeLabel: 'গণনা মোড নির্বাচন',
      modeCalcEta: 'কর্মদক্ষতা নির্ণয় (η)',
      modeFindPower: 'প্রয়োজনীয় ক্ষমতা (Pᵢₙ)',
      ratedPower: 'মোটরের প্রদত্ত ক্ষমতা (Pᵢₙ)',
      waterVolume: 'পানির আয়তন (V)',
      wellDepth: 'কুয়ার গভীরতা (h_well)',
      roofHeight: 'ভবনের উচ্চতা (h_roof)',
      totalLiftHeight: 'মোট উত্তোলন উচ্চতা (h)',
      pumpingTime: 'পাম্পিং সময় (t)',
      targetEfficiency: 'মোটরের কর্মদক্ষতা (η)',
      includeExitKE: 'নির্গমনের গতিশক্তি (½mv²) যুক্ত করুন',
      exitVelocity: 'পানি নির্গমনের বেগ (v)',
      unitKw: 'kW',
      unitHp: 'HP',
      unitMin: 'মিনিট',
      unitSec: 'সেকেন্ড',
      efficiencyGauge: 'হিসাবকৃত কর্মদক্ষতা (η)',
      requiredPowerGauge: 'প্রয়োজনীয় মোটর ক্ষমতা (Pᵢₙ)',
      usefulShare: 'কার্যকর শক্তি',
      wastedShare: 'অপচয় (তাপ ও ঘর্ষণ)',
      overloadTitle: 'মোটরের ক্ষমতা অপর্যাপ্ত (η > 100%)',
      overloadDesc: 'এই সময়ে এতটুকু পানি তোলার জন্য প্রদত্ত ক্ষমতার চেয়ে বেশি কার্যকর ক্ষমতা প্রয়োজন। মোটরের ক্ষমতা বাড়ান বা সময় বৃদ্ধি করুন।',
      waterMassLabel: 'উত্তোলিত পানির ভর (m)',
      usefulWorkLabel: 'কার্যকর কাজ (W_out)',
      effectivePowerLabel: 'কার্যকর ক্ষমতা (P_out)',
      inputPowerLabel: 'প্রদত্ত ক্ষমতা (P_in)',
      wastedEnergyLabel: 'অপচয়কৃত শক্তি (E_loss)',
      totalInputEnergyLabel: 'মোট প্রদত্ত শক্তি (E_in)',
      kineticTermLabel: 'গতিশক্তি অংশ (½mv²)',
      stepMass: 'পানির ভর (m = ρV)',
      stepWork: 'কার্যকর কাজ (W_out)',
      stepOutPower: 'কার্যকর ক্ষমতা (P_out = W_out / t)',
      stepEta: 'কর্মদক্ষতা (η = P_out / P_in × 100%)',
      stepReqPower: 'প্রয়োজনীয় প্রদত্ত ক্ষমতা (P_in = P_out / η)',
      presets: {
        homePump: 'বাসার পাম্প (2 HP, 1000 L)',
        deepWell: 'গভীর নলকূপ (5 kW, 4000 L)',
        highRise: 'বহুতল ভবন (7.5 kW, 5000 L)',
      },
      canvas: {
        rooftopTank: 'ছাদের পানির ট্যাংক',
        riserPipe: 'উত্তোলন পাইপ',
        motorUnit: 'বৈদ্যুতিক মোটর ও পাম্প',
        undergroundWell: 'ভূগর্ভস্থ কুয়া / জলাধার',
        groundLevel: 'ভূমি তল (0 m)',
        thermalLoss: 'তাপ ও ঘর্ষণ অপচয় (E_loss)',
        inputEnergy: 'তড়িৎ শক্তি (E_in)',
        usefulWork: 'পানি উত্তোলন (E_out)',
        energySplitTitle: 'শক্তি বিভাজন প্রবাহ',
        filled: 'পূর্ণ',
        waterDensityNote: 'ρ = 1000 kg/m³ (1 L = 1 kg)',
      },
    },
  },
  en: {
    appTitle: 'Mass-Energy, Power & Efficiency Studio',
    reset: 'Reset',
    play: 'Play',
    pause: 'Pause',
    replay: 'Replay',
    tabs: {
      massEnergyShort: 'Module 1: Mass-Energy (E = mc²)',
      massEnergyFull: "Module 1: Einstein's Mass-Energy Equivalence (E = mc² Lab)",
      powerShort: 'Module 2: Power (P = W/t)',
      powerFull: 'Module 2: Mechanical Power Comparator (P = W/t = Fv)',
      efficiencyShort: 'Module 3: Pump Efficiency (η)',
      efficiencyFull: 'Module 3: Water Pump & Motor Efficiency Workbench (η)',
    },
    sections: {
      controls: 'Control Dock',
      telemetry: 'Live Telemetry & Analysis',
      equationCard: 'Step-by-Step Substitution',
      presets: 'Quick Scenarios',
    },
    m1: {
      subtitle: 'Observe how a tiny mass defect (Δm) in nuclear fission converts into immense radiant energy.',
      massDefectLabel: 'Converted Mass Defect (Δm)',
      unitMg: 'Milligrams (mg)',
      unitG: 'Grams (g)',
      triggerFission: 'Trigger Fission Pulse',
      autoRepeat: 'Auto-Repeat Pulse',
      simSpeed: 'Playback Speed',
      clickHint: 'You can also click directly on the U-235 nucleus to fire a neutron',
      chamberTitle: 'Interactive Nuclear Fission Chamber',
      comparatorTitle: 'Real-World Energy Equivalence Comparator',
      phaseIdle: 'Standby',
      phaseApproach: 'Thermal Neutron Approaching',
      phaseCompound: 'Unstable U-236 Compound Nucleus',
      phaseFission: 'Fission Split & Energy Shockwave',
      energyReleased: 'Energy Released (E)',
      inJoules: 'Joules (J)',
      inMegajoules: 'Scaled Metric Energy',
      inKwh: 'Kilowatt-hours (kWh)',
      coalEquivalent: 'Equivalent Coal Mass',
      coalMetricTons: 'Metric Tons of Coal',
      coalKg: 'Kilograms (kg)',
      householdsPowered: 'Households Powered (1 Mo)',
      householdsNote: 'Based on 300 kWh/month per home',
      nuclearVsCoal: 'Mass-Energy vs Chemical Coal',
      ratioNote: '3 billion times more energy per kg',
      formulaTitle: 'Mass-Energy Relation: E = Δm · c²',
      stepMass: 'Mass Defect (SI kg)',
      stepSpeedOfLight: 'Speed of Light (c)',
      stepSubstitution: 'Substitution',
      stepResult: 'Computed Energy',
      presets: {
        sand: '1 mg (Grain of Sand)',
        pinhead: '10 mg (Pinhead)',
        paperclip: '1 g (Paperclip)',
        coin: '5 g (Metal Coin)',
      },
      canvas: {
        slowNeutron: 'Slow Neutron (n)',
        uranium: 'U-235 Nucleus',
        compound: 'Unstable U-236',
        barium: 'Barium (Ba-141)',
        krypton: 'Krypton (Kr-92)',
        fastNeutrons: '3 Fast Neutrons',
        massDefectBurst: 'Mass Defect Δm → Pure Energy E',
        coalCarsLabel: 'Equivalent Coal Combustion (30 MJ/kg)',
        homesLabel: 'Homes Powered for 1 Month (300 kWh)',
        nuclearDensity: 'Mass-Energy (c²)',
        coalDensity: 'Coal Combustion',
        energyRatio: '3 × 10⁹× denser',
      },
    },
    m2: {
      subtitle: 'Compare Work (W) vs Power (P = W/t) in vertical hoisting and steady-velocity engine drive (P = Fv).',
      modeHoist: 'Dual Hoist Race',
      modeDrive: 'Steady Drive (P = Fv)',
      loadMass: 'Load Mass (m)',
      liftHeight: 'Lift Height (h)',
      timeA: 'Lift A Time (tₐ)',
      timeB: 'Lift B Time (tᵦ)',
      pullForce: 'Pulling Force (F)',
      steadyVelocity: 'Steady Velocity (v)',
      startRace: 'Start Race',
      restartRace: 'Restart Race',
      identicalWorkLabel: 'Identical Work Done (Wₐ = Wᵦ)',
      identicalWorkSub: 'Same load raised to the same height requires identical work, while shorter time demands higher power.',
      liftALabel: 'Lift A',
      liftBLabel: 'Lift B',
      fastUnit: 'Faster',
      slowUnit: 'Slower',
      powerRatioLabel: 'Power Ratio (Pₐ : Pᵦ)',
      powerOutput: 'Mechanical Power (P)',
      watts: 'Watts (W)',
      kilowatts: 'Kilowatts (kW)',
      horsepower: 'Horsepower (HP)',
      workPerSecond: 'Work Done per Second',
      distanceCovered: 'Distance Covered',
      elapsedTime: 'Elapsed Time',
      dimensionTitle: 'Power Dimensions & Units',
      dimensionExplain: 'Rate of doing work: 1 W = 1 J/s',
      hpConversion: '1 HP = 746 W',
      stepWork: 'Total Work Done (W = mgh)',
      stepPowerA: 'Power of Lift A (Pₐ)',
      stepPowerB: 'Power of Lift B (Pᵦ)',
      stepPowerDrive: 'Steady Drive Power (P = Fv)',
      finished: 'Completed',
      lifting: 'Hoisting',
      ready: 'Ready',
      presets: {
        elevator: 'Lift Comparison (120 kg, 20 m)',
        crane: 'Heavy Crane (400 kg, 35 m)',
        stairClimb: 'Stair Climb (65 kg, 12 m)',
        tractor: 'Tractor Tow (2500 N, 6 m/s)',
        locomotive: 'Heavy Engine (8000 N, 18 m/s)',
      },
      canvas: {
        towerA: 'Hoist A',
        towerB: 'Hoist B',
        heightAxis: 'Height (m)',
        workDone: 'Work W',
        appliedForce: 'Traction F',
        resistiveForce: 'Resistance f',
        velocityVec: 'Velocity v',
        steadyState: 'Constant Speed (a = 0, F = f)',
      },
    },
    m3: {
      subtitle: 'Analyze electric pump efficiency (η), hydraulic lift work, and thermal dissipation in real time.',
      solverModeLabel: 'Solver Mode',
      modeCalcEta: 'Calculate Efficiency (η)',
      modeFindPower: 'Find Motor Power (Pᵢₙ)',
      ratedPower: 'Motor Rated Power (Pᵢₙ)',
      waterVolume: 'Water Volume (V)',
      wellDepth: 'Well Depth (h_well)',
      roofHeight: 'Roof Height (h_roof)',
      totalLiftHeight: 'Total Lift Height (h)',
      pumpingTime: 'Pumping Time (t)',
      targetEfficiency: 'Motor Efficiency (η)',
      includeExitKE: 'Include Exit Kinetic Energy (½mv²)',
      exitVelocity: 'Discharge Jet Velocity (v)',
      unitKw: 'kW',
      unitHp: 'HP',
      unitMin: 'min',
      unitSec: 's',
      efficiencyGauge: 'Computed Efficiency (η)',
      requiredPowerGauge: 'Required Motor Power (Pᵢₙ)',
      usefulShare: 'Useful Work',
      wastedShare: 'Heat & Friction Loss',
      overloadTitle: 'Insufficient Motor Power (η > 100%)',
      overloadDesc: 'Required hydraulic output exceeds rated electrical input. Increase rated power or extend pumping time.',
      waterMassLabel: 'Mass of Water Lifted (m)',
      usefulWorkLabel: 'Useful Output Work (W_out)',
      effectivePowerLabel: 'Effective Output Power (P_out)',
      inputPowerLabel: 'Input Electrical Power (P_in)',
      wastedEnergyLabel: 'Wasted Energy (E_loss)',
      totalInputEnergyLabel: 'Total Input Energy (E_in)',
      kineticTermLabel: 'Exit Kinetic Term (½mv²)',
      stepMass: 'Water Mass (m = ρV)',
      stepWork: 'Useful Work (W_out)',
      stepOutPower: 'Output Power (P_out = W_out / t)',
      stepEta: 'Efficiency (η = P_out / P_in × 100%)',
      stepReqPower: 'Required Input Power (P_in = P_out / η)',
      presets: {
        homePump: 'Residential Pump (2 HP, 1000 L)',
        deepWell: 'Deep Borewell (5 kW, 4000 L)',
        highRise: 'High-Rise Tank (7.5 kW, 5000 L)',
      },
      canvas: {
        rooftopTank: 'Rooftop Water Tank',
        riserPipe: 'Hydraulic Riser Pipe',
        motorUnit: 'Electric Motor & Pump',
        undergroundWell: 'Underground Well / Reservoir',
        groundLevel: 'Ground Level (0 m)',
        thermalLoss: 'Thermal & Friction Waste (E_loss)',
        inputEnergy: 'Electrical Input (E_in)',
        usefulWork: 'Hydraulic Lift (E_out)',
        energySplitTitle: 'Energy-Split Flow',
        filled: 'Filled',
        waterDensityNote: 'ρ = 1000 kg/m³ (1 L = 1 kg)',
      },
    },
  },
};
