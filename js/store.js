/**
 * Pit Stop Pass — Persistent Client Store (localStorage)
 * Connects Dashboard, Trip Planner, Trip History, and Pass & Perks.
 */
(function () {
  const STORAGE_KEY = 'psp_app_state_v1';

  const DEFAULT_TRIPS = [
    {
      id: 'trip-seed-1',
      route: 'Mumbai → Lonavala',
      highway: 'NH48',
      date: '07 Dec 2026',
      isoDate: '2026-12-07',
      km: 96,
      stopsVisited: 3,
      xpEarned: 380,
      savedRs: 330,
      mood: 'foodie',
      vehicleName: '250–350cc Motorcycle',
    },
    {
      id: 'trip-seed-2',
      route: 'Pune → Panchgani',
      highway: 'NH48',
      date: '23 Nov 2026',
      isoDate: '2026-11-23',
      km: 104,
      stopsVisited: 3,
      xpEarned: 410,
      savedRs: 360,
      mood: 'scenic',
      vehicleName: '250–350cc Motorcycle',
    },
    {
      id: 'trip-seed-3',
      route: 'Bengaluru → Coorg',
      highway: 'NH275',
      date: '09 Nov 2026',
      isoDate: '2026-11-09',
      km: 268,
      stopsVisited: 4,
      xpEarned: 620,
      savedRs: 420,
      mood: 'scenic',
      vehicleName: '250–350cc Motorcycle',
    },
    {
      id: 'trip-seed-4',
      route: 'Delhi → Jaipur',
      highway: 'NH48',
      date: '25 Oct 2026',
      isoDate: '2026-10-25',
      km: 281,
      stopsVisited: 5,
      xpEarned: 690,
      savedRs: 550,
      mood: 'foodie',
      vehicleName: '250–350cc Motorcycle',
    },
    {
      id: 'trip-seed-5',
      route: 'Chennai → Pondicherry',
      highway: 'ECR',
      date: '11 Oct 2026',
      isoDate: '2026-10-11',
      km: 156,
      stopsVisited: 3,
      xpEarned: 440,
      savedRs: 300,
      mood: 'scenic',
      vehicleName: '250–350cc Motorcycle',
    },
    {
      id: 'trip-seed-6',
      route: 'Kochi → Munnar',
      highway: 'NH85',
      date: '27 Sep 2026',
      isoDate: '2026-09-27',
      km: 128,
      stopsVisited: 4,
      xpEarned: 520,
      savedRs: 390,
      mood: 'scenic',
      vehicleName: '250–350cc Motorcycle',
    },
    {
      id: 'trip-seed-7',
      route: 'Ahmedabad → Udaipur',
      highway: 'NH48',
      date: '13 Sep 2026',
      isoDate: '2026-09-13',
      km: 261,
      stopsVisited: 5,
      xpEarned: 670,
      savedRs: 490,
      mood: 'night',
      vehicleName: '250–350cc Motorcycle',
    },
  ];

  const DEFAULT_REDEMPTIONS = [
    {
      id: 'red-1',
      stopName: 'Khalapur Food Plaza',
      perk: 'Free filter coffee & helmet valet',
      date: '07 Dec 2026',
      savedRs: 180,
    },
    {
      id: 'red-2',
      stopName: 'Lonavala EV & Arcade Hub',
      perk: 'Priority fast charge + ₹150 credit',
      date: '07 Dec 2026',
      savedRs: 150,
    },
    {
      id: 'red-3',
      stopName: 'Wai Highway Pit Stop',
      perk: 'Chain lube & air bay service',
      date: '23 Nov 2026',
      savedRs: 250,
    },
    {
      id: 'red-4',
      stopName: 'Khandala Ghat Viewpoint',
      perk: '20% off misal pav & chai combo',
      date: '23 Nov 2026',
      savedRs: 110,
    },
  ];

  const DEFAULT_ACTIVE_TRIP = {
    id: 'active-mumbai-mahabaleshwar',
    originName: 'Mumbai',
    destName: 'Mahabaleshwar',
    origin: { lat: 19.0760, lng: 72.8777 },
    dest: { lat: 17.9307, lng: 73.6477 },
    highway: 'NH48',
    summary: 'Via Mumbai–Pune Expressway, Khopoli exit, and Pasarni Ghat.',
    distanceKm: 263,
    leaveTime: '05:30',
    arrivalTime: '11:25',
    durationMin: 355,
    fuelCostRs: 912,
    vehicleId: 'bike-350',
    vehicleName: '250–350cc Motorcycle',
    moodId: 'scenic',
    nightWarning: null,
    checkedStopIds: [],
    routeCoords: [
      [19.0760, 72.8777],
      [18.8286, 73.2775],
      [18.7557, 73.3746],
      [17.9547, 73.8902],
      [17.9307, 73.6477],
    ],
    stops: [
      {
        id: 'stop-khalapur',
        name: 'Khalapur Food Plaza',
        town: 'Khalapur',
        kmFromStart: 52,
        lat: 18.8286,
        lng: 73.2775,
        category: 'Coffee & Chai',
        perkTitle: 'Free filter coffee & helmet valet',
        perkValue: 120,
        dwellMin: 20,
        xp: 120,
        eta: '06:26',
        depart: '06:46',
      },
      {
        id: 'stop-khandala',
        name: 'Khandala Ghat Viewpoint',
        town: 'Khandala',
        kmFromStart: 84,
        lat: 18.7557,
        lng: 73.3746,
        category: 'Viewpoint',
        perkTitle: '20% off misal pav & chai combo',
        perkValue: 90,
        dwellMin: 25,
        xp: 150,
        eta: '07:20',
        depart: '07:45',
      },
      {
        id: 'stop-wai',
        name: 'Wai Highway Pit Stop',
        town: 'Wai',
        kmFromStart: 228,
        lat: 17.9547,
        lng: 73.8902,
        category: 'EV & Service',
        perkTitle: 'Priority air & chain lube bay + cold towel',
        perkValue: 110,
        dwellMin: 20,
        xp: 150,
        eta: '10:19',
        depart: '10:39',
      },
    ],
  };

  function getDefaultState() {
    return {
      rider: {
        name: 'Aarav Mehta',
        plate: 'MH-02',
        homeCity: 'Mumbai',
        primaryBike: 'Himalayan 450',
        xp: 4280,
      },
      pass: {
        tierId: 'club',
        passId: 'PSP-IN-8842',
        validThru: '31 Mar 2027',
        memberSince: '14 Jan 2025',
        autoRenew: true,
        savedSeasonRs: 3840,
        perksClaimedCount: 27,
      },
      activeTrip: JSON.parse(JSON.stringify(DEFAULT_ACTIVE_TRIP)),
      trips: JSON.parse(JSON.stringify(DEFAULT_TRIPS)),
      redemptions: JSON.parse(JSON.stringify(DEFAULT_REDEMPTIONS)),
    };
  }

  const WINDOW_NAME_PREFIX = 'PSP_STATE:';

  function compactCoords(coords, maxPoints = 90) {
    if (!Array.isArray(coords) || coords.length <= maxPoints) return coords || [];
    const out = [];
    const step = (coords.length - 1) / (maxPoints - 1);
    for (let i = 0; i < maxPoints - 1; i++) {
      const pt = coords[Math.round(i * step)];
      out.push([Math.round(pt[0] * 10000) / 10000, Math.round(pt[1] * 10000) / 10000]);
    }
    const last = coords[coords.length - 1];
    out.push([Math.round(last[0] * 10000) / 10000, Math.round(last[1] * 10000) / 10000]);
    return out;
  }

  function mergeWithDefaults(parsed) {
    const def = getDefaultState();
    return {
      updatedAt: parsed.updatedAt || 0,
      rider: { ...def.rider, ...(parsed.rider || {}) },
      pass: { ...def.pass, ...(parsed.pass || {}) },
      activeTrip: parsed.activeTrip || def.activeTrip,
      trips: Array.isArray(parsed.trips) ? parsed.trips : def.trips,
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : def.redemptions,
    };
  }

  function loadState() {
    let lsParsed = null;
    let wnParsed = null;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) lsParsed = JSON.parse(raw);
    } catch (err) {}

    try {
      if (typeof window !== 'undefined' && typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_PREFIX)) {
        wnParsed = JSON.parse(window.name.slice(WINDOW_NAME_PREFIX.length));
      }
    } catch (err) {}

    if (wnParsed && lsParsed) {
      const chosen = (wnParsed.updatedAt || 0) > (lsParsed.updatedAt || 0) ? wnParsed : lsParsed;
      const merged = mergeWithDefaults(chosen);
      saveState(merged, true);
      return merged;
    }
    if (wnParsed) {
      const merged = mergeWithDefaults(wnParsed);
      saveState(merged, true);
      return merged;
    }
    if (lsParsed) {
      const merged = mergeWithDefaults(lsParsed);
      saveState(merged, true);
      return merged;
    }

    const fresh = getDefaultState();
    fresh.updatedAt = Date.now();
    saveState(fresh, true);
    return fresh;
  }

  function saveState(state, preserveTimestamp = false) {
    if (!preserveTimestamp) {
      state.updatedAt = Date.now();
    }
    if (state.activeTrip && Array.isArray(state.activeTrip.routeCoords)) {
      state.activeTrip.routeCoords = compactCoords(state.activeTrip.routeCoords, 90);
    }
    if (Array.isArray(state.trips)) {
      state.trips = state.trips.map((t) =>
        t && Array.isArray(t.routeCoords) ? { ...t, routeCoords: compactCoords(t.routeCoords, 60) } : t
      );
    }
    const serialized = JSON.stringify(state);
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch (err) {}
    try {
      if (typeof window !== 'undefined') {
        window.name = WINDOW_NAME_PREFIX + serialized;
      }
    } catch (err) {}
  }

  function formatTodayDate() {
    const d = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = String(d.getDate()).padStart(2, '0');
    return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function getRankInfo(xp) {
    const ranks = [
      { min: 0, max: 1000, title: 'Highway Rookie', tier: 1, next: 'Mile Eater' },
      { min: 1000, max: 2500, title: 'Mile Eater', tier: 2, next: 'Ghat Specialist' },
      { min: 2500, max: 3800, title: 'Ghat Specialist', tier: 3, next: 'Highway Captain' },
      { min: 3800, max: 5000, title: 'Highway Captain', tier: 4, next: 'Expressway Legend' },
      { min: 5000, max: 7500, title: 'Expressway Legend', tier: 5, next: 'Iron Butt Grandmaster' },
    ];
    let current = ranks[0];
    for (const r of ranks) {
      if (xp >= r.min) current = r;
    }
    const pct = Math.min(100, Math.max(0, (xp / current.max) * 100));
    const remaining = Math.max(0, current.max - xp);
    return { ...current, pct, remaining };
  }

  function getActivePassTier(state) {
    const tiers = (window.PSP_DATA && window.PSP_DATA.passTiers) || [];
    if (!state.pass || state.pass.tierId === 'none') {
      return {
        id: 'none',
        name: 'No Active Pass',
        price: 0,
        validityLabel: 'Pay as you go',
        maxStops: 0,
        xpMultiplier: 1,
        summary: 'Activate a pass from Trip Planner or Pass & Perks to unlock perks.',
      };
    }
    return tiers.find((t) => t.id === state.pass.tierId) || tiers[2];
  }

  function checkInStop(stopId) {
    const state = loadState();
    const trip = state.activeTrip;
    if (!trip) return { ok: false, state };
    if (!Array.isArray(trip.checkedStopIds)) trip.checkedStopIds = [];
    if (trip.checkedStopIds.includes(stopId)) return { ok: false, already: true, state };

    const stop = (trip.stops || []).find((s) => s.id === stopId);
    if (!stop) return { ok: false, state };

    const tier = getActivePassTier(state);
    const mult = tier.xpMultiplier || 1;
    const xpAwarded = (stop.xp || 100) * mult;
    const hasPass = state.pass && state.pass.tierId !== 'none';
    const perkSaved = hasPass ? (stop.perkValue || 0) : 0;

    trip.checkedStopIds.push(stopId);
    state.rider.xp = (state.rider.xp || 0) + xpAwarded;

    if (hasPass) {
      state.pass.savedSeasonRs = (state.pass.savedSeasonRs || 0) + perkSaved;
      state.pass.perksClaimedCount = (state.pass.perksClaimedCount || 0) + 1;
      state.redemptions.unshift({
        id: 'red-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        stopName: stop.name,
        perk: stop.perkTitle,
        date: formatTodayDate(),
        savedRs: perkSaved,
      });
    }

    saveState(state);
    return { ok: true, xpAwarded, perkSaved, mult, stop, state };
  }

  function buildTripRecord(trip, status = 'Saved') {
    const tier = getActivePassTier(loadState());
    const mult = tier.xpMultiplier || 1;
    const hasPass = tier.id !== 'none';
    const stops = trip.stops || [];
    const checkedIds = trip.checkedStopIds || [];
    const countedStops =
      status === 'Completed' && checkedIds.length > 0
        ? stops.filter((s) => checkedIds.includes(s.id))
        : stops;

    const xpEarned = countedStops.reduce((acc, s) => acc + (s.xp || 100) * mult, 0);
    const savedRs = hasPass ? countedStops.reduce((acc, s) => acc + (s.perkValue || 0), 0) : 0;

    return {
      id: trip.historyId || 'trip-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      route: `${trip.originName} → ${trip.destName}`,
      originName: trip.originName,
      destName: trip.destName,
      origin: trip.origin,
      dest: trip.dest,
      highway: trip.highway || 'NH',
      date: formatTodayDate(),
      isoDate: new Date().toISOString().slice(0, 10),
      km: Math.round(trip.distanceKm || 0),
      stopsVisited: countedStops.length,
      xpEarned,
      savedRs,
      fuelCostRs: trip.fuelCostRs || 0,
      leaveTime: trip.leaveTime || '05:30',
      arrivalTime: trip.arrivalTime || '',
      mood: trip.moodId || 'scenic',
      vehicleId: trip.vehicleId || 'bike-350',
      vehicleName: trip.vehicleName || '250–350cc Motorcycle',
      status,
      stops,
      routeCoords: compactCoords(trip.routeCoords || [], 60),
      nightWarning: trip.nightWarning || null,
    };
  }

  function saveTripToHistory(plannedTrip, status = 'Saved') {
    const state = loadState();
    const record = buildTripRecord(plannedTrip, status);
    const existingIdx = state.trips.findIndex(
      (t) =>
        t.id === record.id ||
        (t.route === record.route && t.isoDate === record.isoDate && (t.status || 'Completed') !== 'Completed')
    );
    if (existingIdx >= 0) {
      const keepId = state.trips[existingIdx].id;
      state.trips[existingIdx] = { ...state.trips[existingIdx], ...record, id: keepId };
      saveState(state);
      return { ok: true, entry: state.trips[existingIdx], state };
    }
    state.trips.unshift(record);
    saveState(state);
    return { ok: true, entry: record, state };
  }

  function setActiveTrip(plannedTrip, alsoSaveToHistory = true) {
    const state = loadState();
    const historyId = plannedTrip.historyId || 'trip-' + Date.now();
    state.activeTrip = {
      ...plannedTrip,
      routeCoords: compactCoords(plannedTrip.routeCoords || [], 90),
      historyId,
      checkedStopIds: [],
    };
    if (alsoSaveToHistory) {
      const record = buildTripRecord({ ...plannedTrip, historyId }, 'Planned');
      const existingIdx = state.trips.findIndex(
        (t) =>
          t.id === historyId ||
          (t.route === record.route && t.isoDate === record.isoDate && (t.status || 'Completed') !== 'Completed')
      );
      if (existingIdx >= 0) {
        const keepId = state.trips[existingIdx].id;
        state.activeTrip.historyId = keepId;
        state.trips[existingIdx] = { ...state.trips[existingIdx], ...record, id: keepId };
      } else {
        state.trips.unshift(record);
      }
    }
    saveState(state);
    return state;
  }

  function completeActiveTrip() {
    const state = loadState();
    const trip = state.activeTrip;
    if (!trip) return { ok: false, state };

    const checkedIds = trip.checkedStopIds || [];
    const tier = getActivePassTier(state);
    const mult = tier.xpMultiplier || 1;
    const hasPass = state.pass && state.pass.tierId !== 'none';

    const checkedStops = (trip.stops || []).filter((s) => checkedIds.includes(s.id));
    const stopsCount = checkedStops.length > 0 ? checkedStops.length : (trip.stops || []).length;

    let xpFromTrip = checkedStops.reduce((acc, s) => acc + (s.xp || 100) * mult, 0);
    if (checkedStops.length === 0) {
      xpFromTrip = (trip.stops || []).reduce((acc, s) => acc + (s.xp || 100) * mult, 0);
      state.rider.xp += xpFromTrip;
    }

    const savedFromTrip = hasPass
      ? (checkedStops.length > 0 ? checkedStops : trip.stops || []).reduce((acc, s) => acc + (s.perkValue || 0), 0)
      : 0;

    const record = buildTripRecord(trip, 'Completed');
    record.stopsVisited = stopsCount;
    record.xpEarned = xpFromTrip;
    record.savedRs = savedFromTrip;

    const existingIdx = trip.historyId ? state.trips.findIndex((t) => t.id === trip.historyId) : -1;
    if (existingIdx >= 0) {
      state.trips[existingIdx] = record;
    } else {
      state.trips.unshift(record);
    }

    saveState(state);
    return { ok: true, entry: record, state };
  }

  function markTripCompleted(tripId) {
    const state = loadState();
    const idx = state.trips.findIndex((t) => t.id === tripId);
    if (idx < 0) return { ok: false, state };
    const t = state.trips[idx];
    if (t.status !== 'Completed') {
      t.status = 'Completed';
      state.rider.xp = (state.rider.xp || 0) + (t.xpEarned || 0);
      if (state.pass && state.pass.tierId !== 'none') {
        state.pass.savedSeasonRs = (state.pass.savedSeasonRs || 0) + (t.savedRs || 0);
      }
      saveState(state);
    }
    return { ok: true, state };
  }

  function loadHistoryTripAsActive(tripId) {
    const state = loadState();
    const t = state.trips.find((x) => x.id === tripId);
    if (!t || !t.origin || !t.dest) return { ok: false, trip: t, state };
    state.activeTrip = {
      id: 'active-' + Date.now(),
      historyId: t.id,
      originName: t.originName,
      destName: t.destName,
      origin: t.origin,
      dest: t.dest,
      highway: t.highway,
      summary: `${t.highway} • ${t.vehicleName || 'Ride'} • ${(t.stops || []).length} pit stops planned.`,
      distanceKm: t.km,
      leaveTime: t.leaveTime || '05:30',
      arrivalTime: t.arrivalTime || '--:--',
      durationMin: 0,
      fuelCostRs: t.fuelCostRs || 0,
      vehicleId: t.vehicleId || 'bike-350',
      vehicleName: t.vehicleName || '250–350cc Motorcycle',
      moodId: t.mood || 'scenic',
      nightWarning: t.nightWarning || null,
      routeCoords: t.routeCoords || [],
      stops: t.stops || [],
      checkedStopIds: [],
    };
    saveState(state);
    return { ok: true, state };
  }

  function deleteTrip(tripId) {
    const state = loadState();
    state.trips = (state.trips || []).filter((t) => t.id !== tripId);
    saveState(state);
    return state;
  }

  function activatePass(tierId) {
    const state = loadState();
    const tiers = (window.PSP_DATA && window.PSP_DATA.passTiers) || [];
    const tier = tiers.find((t) => t.id === tierId);
    if (!tier) return state;

    const now = new Date();
    const expiry = new Date(now.getTime() + tier.validDays * 86400000);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const validThru = `${String(expiry.getDate()).padStart(2, '0')} ${months[expiry.getMonth()]} ${expiry.getFullYear()}`;
    const code = 'PSP-IN-' + String(Math.floor(1000 + Math.random() * 8999));

    state.pass = {
      ...state.pass,
      tierId: tier.id,
      passId: code,
      validThru,
      autoRenew: tier.id === 'club',
    };
    saveState(state);
    return state;
  }

  function addCustomTripToHistory(entry) {
    const state = loadState();
    state.trips.unshift({
      id: 'trip-' + Date.now(),
      ...entry,
    });
    state.rider.xp = (state.rider.xp || 0) + (entry.xpEarned || 0);
    saveState(state);
    return state;
  }

  function updateRiderProfile(patch) {
    const state = loadState();
    state.rider = { ...state.rider, ...patch };
    saveState(state);
    return state;
  }

  function resetDemoState() {
    const fresh = getDefaultState();
    saveState(fresh);
    return fresh;
  }

  window.PSP_STORE = {
    loadState,
    saveState,
    getRankInfo,
    getActivePassTier,
    checkInStop,
    saveTripToHistory,
    setActiveTrip,
    completeActiveTrip,
    markTripCompleted,
    loadHistoryTripAsActive,
    deleteTrip,
    activatePass,
    addCustomTripToHistory,
    updateRiderProfile,
    resetDemoState,
  };
})();
