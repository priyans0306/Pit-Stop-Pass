/**
 * Pit Stop Pass — Live Geocoding, Real Road Routing (OSRM),
 * Smart Pit Stop Discovery, Timed Itinerary, Night-Driving Check,
 * Honest Pass Calculator, and Drive-Matched Road Playlist.
 */
(function () {
  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function computeCumulativeDistances(coords) {
    const cum = [0];
    for (let i = 1; i < coords.length; i++) {
      const d = haversineKm(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]);
      cum.push(cum[i - 1] + d);
    }
    return cum;
  }

  function findNearestPointOnRoute(lat, lng, coords, cumDistances) {
    let bestIdx = 0;
    let bestDist = Infinity;
    const step = coords.length > 400 ? Math.ceil(coords.length / 400) : 1;
    for (let i = 0; i < coords.length; i += step) {
      const d = haversineKm(lat, lng, coords[i][0], coords[i][1]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    // Refine around bestIdx
    const start = Math.max(0, bestIdx - step);
    const end = Math.min(coords.length - 1, bestIdx + step);
    for (let i = start; i <= end; i++) {
      const d = haversineKm(lat, lng, coords[i][0], coords[i][1]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return {
      distToRouteKm: bestDist,
      kmAlongRoute: cumDistances[bestIdx] || 0,
      idx: bestIdx,
    };
  }

  function interpolateAtKm(coords, cumDistances, targetKm) {
    for (let i = 1; i < cumDistances.length; i++) {
      if (cumDistances[i] >= targetKm) {
        const span = cumDistances[i] - cumDistances[i - 1] || 1;
        const t = (targetKm - cumDistances[i - 1]) / span;
        return [
          coords[i - 1][0] + t * (coords[i][0] - coords[i - 1][0]),
          coords[i - 1][1] + t * (coords[i][1] - coords[i - 1][1]),
        ];
      }
    }
    return coords[coords.length - 1];
  }

  /**
   * Search Indian cities locally first, then Nominatim OSM for any Indian place.
   */
  async function searchPlaces(query) {
    const q = (query || '').trim();
    if (!q) return [];
    const lower = q.toLowerCase();

    const cities = (window.PSP_DATA && window.PSP_DATA.cities) || [];
    const localMatches = cities
      .filter((c) => c.name.toLowerCase().includes(lower) || c.state.toLowerCase().includes(lower))
      .slice(0, 4)
      .map((c) => ({
        name: c.name,
        displayName: `${c.name}, ${c.state}`,
        lat: c.lat,
        lng: c.lng,
        source: 'local',
      }));

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        const remoteMatches = (json || []).map((item) => {
          const shortName = item.display_name.split(',').slice(0, 2).join(', ');
          return {
            name: item.name || item.display_name.split(',')[0].trim(),
            displayName: shortName,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
            source: 'osm',
          };
        });
        // Merge without duplicates near same coords
        const merged = [...localMatches];
        for (const r of remoteMatches) {
          const dup = merged.some((m) => haversineKm(m.lat, m.lng, r.lat, r.lng) < 8);
          if (!dup) merged.push(r);
        }
        return merged.slice(0, 6);
      }
    } catch (e) {
      // Fallback to local matches cleanly
    }
    return localMatches;
  }

  /**
   * Resolve a place string to coordinates (exact city or live Nominatim).
   */
  async function resolvePlace(query) {
    const q = (query || '').trim();
    if (!q) return null;
    const lower = q.toLowerCase();
    const cities = (window.PSP_DATA && window.PSP_DATA.cities) || [];
    const exact = cities.find(
      (c) =>
        c.name.toLowerCase() === lower ||
        `${c.name}, ${c.state}`.toLowerCase() === lower ||
        c.name.toLowerCase().startsWith(lower + ' (')
    );
    if (exact) {
      return { name: exact.name, displayName: `${exact.name}, ${exact.state}`, lat: exact.lat, lng: exact.lng };
    }
    const aliases = {
      delhi: 'New Delhi',
      goa: 'Goa (Panjim)',
      panjim: 'Goa (Panjim)',
      panaji: 'Goa (Panjim)',
      coorg: 'Madikeri (Coorg)',
      madikeri: 'Madikeri (Coorg)',
      pondicherry: 'Puducherry',
      pondy: 'Puducherry',
      bangalore: 'Bengaluru',
      bombay: 'Mumbai',
      madras: 'Chennai',
      calcutta: 'Kolkata',
    };
    if (aliases[lower]) {
      const aliased = cities.find((c) => c.name === aliases[lower]);
      if (aliased) {
        return { name: aliased.name, displayName: `${aliased.name}, ${aliased.state}`, lat: aliased.lat, lng: aliased.lng };
      }
    }
    const matches = await searchPlaces(q);
    return matches[0] || null;
  }

  /**
   * Fetch real highway road geometry via OSRM, with offline fallback.
   */
  async function fetchRoadRoute(origin, dest) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
          const r = data.routes[0];
          const coords = r.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          const refs = new Set();
          for (const leg of r.legs || []) {
            for (const step of leg.steps || []) {
              if (step.ref) {
                step.ref.split(';').forEach((rf) => {
                  const clean = rf.trim();
                  if (/^(NH|SH|NE|AH|ECR)/i.test(clean)) refs.add(clean);
                });
              }
            }
          }
          const highwayLabel = Array.from(refs).slice(0, 2).join(' / ') || 'Indian Highway';
          return {
            distanceKm: Math.round((r.distance / 1000) * 10) / 10,
            osrmDurationMin: Math.round(r.duration / 60),
            coordinates: coords,
            highwayLabel,
            source: 'osrm',
          };
        }
      }
    } catch (err) {
      // Fall through to geometric fallback
    }

    // Fallback: interpolated highway polyline + road factor (1.26x straight line)
    const straightKm = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng);
    const estRoadKm = Math.max(12, Math.round(straightKm * 1.26));
    const steps = 24;
    const coords = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Subtle highway arc offset
      const arc = Math.sin(t * Math.PI) * 0.08 * (origin.lat > dest.lat ? 1 : -1);
      coords.push([
        origin.lat + t * (dest.lat - origin.lat) + arc * 0.4,
        origin.lng + t * (dest.lng - origin.lng) - arc * 0.3,
      ]);
    }
    return {
      distanceKm: estRoadKm,
      osrmDurationMin: Math.round((estRoadKm / 58) * 60),
      coordinates: coords,
      highwayLabel: 'Highway Corridor',
      source: 'estimated',
    };
  }

  /**
   * Query real OpenStreetMap highway amenities (fuel/cafe/restaurant) via Overpass API
   * at sampled points along a custom route so ANY road in India gets real stop names!
   */
  async function fetchLiveOsmStopsAlongRoute(coords, cumDistances, targetKms) {
    if (!targetKms.length) return [];
    try {
      const samplePoints = targetKms.slice(0, 5).map((km) => interpolateAtKm(coords, cumDistances, km));
      const aroundClauses = samplePoints
        .map(
          ([lat, lng]) =>
            `node["amenity"~"fuel|cafe|restaurant|fast_food"]["name"](around:6500,${lat.toFixed(4)},${lng.toFixed(4)});`
        )
        .join('');
      const query = `[out:json][timeout:6];(${aroundClauses});out body 25;`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: 'data=' + encodeURIComponent(query),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return [];
      const data = await res.json();
      return (data.elements || []).filter((el) => el.tags && el.tags.name && el.lat && el.lon);
    } catch (e) {
      return [];
    }
  }

  const MOOD_TEMPLATES = {
    foodie: [
      { category: 'Dhaba & Food', perkTitle: 'Free kulhad chai & 20% off highway thali', perkValue: 110, dwellMin: 25, xp: 130 },
      { category: 'Coffee & Chai', perkTitle: 'Complimentary filter coffee & bun maska', perkValue: 85, dwellMin: 20, xp: 110 },
      { category: 'Bakery & Snacks', perkTitle: 'Free regional snack platter + cold lassi', perkValue: 100, dwellMin: 20, xp: 120 },
    ],
    night: [
      { category: '24×7 Fuel & Cafe', perkTitle: 'Free double espresso + visor & headlamp clean', perkValue: 95, dwellMin: 15, xp: 130 },
      { category: 'EV & Service', perkTitle: '24×7 lit bay + ₹120 fuel/EV cashback', perkValue: 120, dwellMin: 20, xp: 140 },
      { category: 'Dhaba & Food', perkTitle: 'Late-night hot parantha & ginger chai', perkValue: 100, dwellMin: 25, xp: 120 },
    ],
    scenic: [
      { category: 'Viewpoint', perkTitle: 'Free lemon cooler + reserved scenic deck bay', perkValue: 90, dwellMin: 25, xp: 140 },
      { category: 'Coffee & Chai', perkTitle: 'Complimentary estate brew & helmet valet', perkValue: 110, dwellMin: 20, xp: 120 },
      { category: 'EV & Service', perkTitle: 'Free tyre check, chain lube & cold towel', perkValue: 105, dwellMin: 20, xp: 130 },
    ],
    game: [
      { category: 'Gaming & Arcade', perkTitle: '25 min racing sim / arcade pass + cold brew', perkValue: 140, dwellMin: 30, xp: 150 },
      { category: 'Gaming & Arcade', perkTitle: 'Free pool table frame + ₹80 snack credit', perkValue: 115, dwellMin: 25, xp: 130 },
      { category: '24×7 Fuel & Cafe', perkTitle: 'Group rider lounge + ₹100 fuel/EV rebate', perkValue: 100, dwellMin: 20, xp: 120 },
    ],
  };

  const VEHICLE_PERK_REPLACEMENTS = {
    car: [
      ['helmet valet', 'priority car parking'],
      ['helmet lock', 'secure car parking'],
      ['visor clean', 'windshield clean'],
      ['chain lube bay', 'tyre-pressure check'],
      ['chain tension check', 'tyre-pressure check'],
      ['chain lube', 'tyre-pressure check'],
      ['bike bay', 'car parking'],
      ['rider lounge', 'travel lounge'],
      ['EV/fuel cashback', 'fuel cashback'],
      ['fuel/EV cashback', 'fuel cashback'],
      ['EV/fuel credit', 'fuel credit'],
      ['fuel/EV credit', 'fuel credit'],
      ['EV charge credit', 'fuel credit'],
    ],
    ev: [
      ['helmet valet', 'reserved charging bay'],
      ['helmet lock', 'reserved charging bay'],
      ['visor clean', 'windshield clean'],
      ['chain lube bay', 'charging-bay check'],
      ['chain tension check', 'charging-bay check'],
      ['chain lube', 'charging-bay check'],
      ['bike bay', 'EV charging bay'],
      ['rider lounge', 'EV lounge'],
      ['fuel/EV cashback', 'EV charging cashback'],
      ['EV/fuel cashback', 'EV charging cashback'],
      ['fuel/EV credit', 'EV charging credit'],
      ['EV/fuel credit', 'EV charging credit'],
      ['fuel credit', 'EV charging credit'],
    ],
  };

  function personalizeStopForVehicle(stop, vehicle) {
    const vehicleType = vehicle.id === 'ev' ? 'ev' : vehicle.id.startsWith('bike-') ? 'bike' : 'car';
    const replacements = VEHICLE_PERK_REPLACEMENTS[vehicleType] || [];
    let perkTitle = stop.perkTitle;

    for (const [from, to] of replacements) {
      perkTitle = perkTitle.split(from).join(to);
    }

    return { ...stop, perkTitle };
  }

  /**
   * Discovers curated partner stops along the route, and for custom corridors
   * enriches with real Overpass OSM roadside stops or spaced Pit Stop Pass hubs.
   */
  async function discoverStopsForRoute(routeData, vehicle, moodId, customRouteMatch) {
    const coords = routeData.coordinates;
    const cumDistances = computeCumulativeDistances(coords);
    const totalGeomKm = cumDistances[cumDistances.length - 1] || routeData.distanceKm;
    const scaleFactor = totalGeomKm > 0 ? routeData.distanceKm / totalGeomKm : 1;

    // 1. Match any of our 28 curated Partner Stops that lie along this corridor
    const curated = (window.PSP_DATA && window.PSP_DATA.partnerStops) || [];
    const matchedCurated = [];

    for (const stop of curated) {
      const proj = findNearestPointOnRoute(stop.lat, stop.lng, coords, cumDistances);
      const isSameRoute = customRouteMatch && stop.routeId === customRouteMatch.id;
      if (isSameRoute || proj.distToRouteKm <= 28) {
        const kmAlong = Math.round(proj.kmAlongRoute * scaleFactor);
        // Skip stops right at origin/destination (< 15 km or > total - 10 km) unless same curated route
        if (isSameRoute || (kmAlong >= 15 && kmAlong <= routeData.distanceKm - 10)) {
          const moodMatch = stop.moods && stop.moods.includes(moodId);
          matchedCurated.push({
            ...personalizeStopForVehicle(stop, vehicle),
            kmFromStart: isSameRoute ? stop.kmFromStart : kmAlong,
            moodMatch,
            isCurated: true,
          });
        }
      }
    }

    matchedCurated.sort((a, b) => a.kmFromStart - b.kmFromStart);

    // Deduplicate stops too close together (< 22 km) keeping mood matches first
    const filteredCurated = [];
    for (const s of matchedCurated) {
      const prev = filteredCurated[filteredCurated.length - 1];
      if (!prev || s.kmFromStart - prev.kmFromStart >= 22) {
        filteredCurated.push(s);
      } else if (s.moodMatch && !prev.moodMatch) {
        filteredCurated[filteredCurated.length - 1] = s;
      }
    }

    // If we already have >= 3 curated stops and covers route decently, return prioritized set
    const spacing = vehicle.idealStopSpacingKm || 70;
    const desiredCount = Math.min(7, Math.max(2, Math.floor(routeData.distanceKm / spacing)));

    if (filteredCurated.length >= Math.min(3, desiredCount) && customRouteMatch) {
      return filteredCurated;
    }

    // 2. For any custom corridor in India, compute ideal km targets not already covered
    const targetKms = [];
    const stepKm = routeData.distanceKm / (desiredCount + 1);
    for (let i = 1; i <= desiredCount; i++) {
      const target = Math.round(stepKm * i);
      const coveredNearby = filteredCurated.some((s) => Math.abs(s.kmFromStart - target) < 35);
      if (!coveredNearby && target >= 18 && target <= routeData.distanceKm - 15) {
        targetKms.push(target);
      }
    }

    const generatedStops = [];
    if (targetKms.length > 0) {
      const geomTargets = targetKms.map((km) => km / (scaleFactor || 1));
      const osmCandidates = await fetchLiveOsmStopsAlongRoute(coords, cumDistances, geomTargets);
      const templates = MOOD_TEMPLATES[moodId] || MOOD_TEMPLATES.foodie;

      targetKms.forEach((kmTarget, idx) => {
        const pt = interpolateAtKm(coords, cumDistances, kmTarget / (scaleFactor || 1));
        const tpl = templates[idx % templates.length];

        // Pick closest OSM place near this target if available
        let bestOsm = null;
        let bestOsmDist = Infinity;
        for (const el of osmCandidates) {
          const d = haversineKm(pt[0], pt[1], el.lat, el.lon);
          if (d < bestOsmDist && !generatedStops.some((g) => g.name === el.tags.name)) {
            bestOsmDist = d;
            bestOsm = el;
          }
        }

        const stopName = bestOsm
          ? `${bestOsm.tags.name} (PSP Partner)`
          : `${routeData.highwayLabel} Mile-${kmTarget} Pit Hub`;

        generatedStops.push(personalizeStopForVehicle({
          id: `custom-stop-${kmTarget}-${idx}`,
          name: stopName,
          town: bestOsm && bestOsm.tags['addr:city'] ? bestOsm.tags['addr:city'] : `KM ${kmTarget}`,
          highway: routeData.highwayLabel,
          kmFromStart: kmTarget,
          lat: bestOsm ? bestOsm.lat : pt[0],
          lng: bestOsm ? bestOsm.lon : pt[1],
          category: tpl.category,
          moods: [moodId],
          moodMatch: true,
          perkTitle: tpl.perkTitle,
          perkValue: tpl.perkValue,
          dwellMin: tpl.dwellMin,
          xp: tpl.xp,
          amenities: bestOsm ? ['Live OSM Verified', 'Partner Perk', 'Parking'] : ['Partner Perk', 'Restrooms', 'Air Bay'],
          rating: 4.6,
          isCurated: false,
          isLiveOsm: Boolean(bestOsm),
        }, vehicle));
      });
    }

    return [...filteredCurated, ...generatedStops].sort((a, b) => a.kmFromStart - b.kmFromStart);
  }

  function parseTimeToMinutes(hhmm) {
    const [h, m] = (hhmm || '05:30').split(':').map((n) => parseInt(n, 10));
    return (isNaN(h) ? 5 : h) * 60 + (isNaN(m) ? 30 : m);
  }

  function formatMinutesToClock(totalMin) {
    const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    const dayOffset = Math.floor(Math.round(totalMin) / 1440);
    const str = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return dayOffset > 0 ? `${str} (+${dayOffset}d)` : str;
  }

  function formatDuration(totalMin) {
    const h = Math.floor(totalMin / 60);
    const m = Math.round(totalMin % 60);
    if (h === 0) return `${m}m`;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  function isNightClock(totalMin, thresholdHHMM = '18:30') {
    const thresh = parseTimeToMinutes(thresholdHHMM);
    const mod = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    return mod >= thresh || mod < 330; // after sunset or before 05:30 AM
  }

  /**
   * Builds the full timed itinerary, fuel estimate, night warning,
   * honest pass comparison table, and drive-length-matched playlist.
   */
  function buildItinerary({
    origin,
    dest,
    routeData,
    stops,
    selectedStopIds,
    vehicle,
    mileage,
    fuelPrice,
    moodId,
    leaveTime,
    matchedCuratedRoute,
  }) {
    const startMin = parseTimeToMinutes(leaveTime);
    const avgSpeed = vehicle.avgSpeedKmh || 56;
    const activeStops = stops.filter((s) => !selectedStopIds || selectedStopIds.includes(s.id));

    let prevKm = 0;
    let clockMin = startMin;
    let totalDriveMin = 0;
    let totalDwellMin = 0;
    let firstNightStop = null;

    const nightThreshold = (matchedCuratedRoute && matchedCuratedRoute.nightWarningAfter) || '18:30';

    const timedStops = activeStops.map((stop) => {
      const legKm = Math.max(1, stop.kmFromStart - prevKm);
      const legDriveMin = Math.round((legKm / avgSpeed) * 60);
      clockMin += legDriveMin;
      totalDriveMin += legDriveMin;

      const etaMin = clockMin;
      const eta = formatMinutesToClock(etaMin);
      const isNight = isNightClock(etaMin, nightThreshold);
      if (isNight && !firstNightStop) firstNightStop = stop;

      const dwell = stop.dwellMin || 20;
      clockMin += dwell;
      totalDwellMin += dwell;

      prevKm = stop.kmFromStart;
      return {
        ...stop,
        legKm: Math.round(legKm),
        etaMin,
        eta,
        depart: formatMinutesToClock(clockMin),
        isNight,
      };
    });

    const finalLegKm = Math.max(0, routeData.distanceKm - prevKm);
    const finalDriveMin = Math.round((finalLegKm / avgSpeed) * 60);
    totalDriveMin += finalDriveMin;
    clockMin += finalDriveMin;

    const arrivalMin = clockMin;
    const arrivalTime = formatMinutesToClock(arrivalMin);
    const totalTripMin = totalDriveMin + totalDwellMin;

    // Night-driving advisory (Brake Red)
    let nightWarning = null;
    const destLabel = (dest && (dest.name || dest.destName)) || 'your destination';
    const arrivesAtNight = isNightClock(arrivalMin, nightThreshold);
    const isMountain =
      (matchedCuratedRoute && matchedCuratedRoute.isMountain) ||
      /manali|shimla|leh|munnar|ooty|coorg|darjeeling|mahabaleshwar/i.test(destLabel);

    if (arrivesAtNight || firstNightStop) {
      if (isMountain && /manali|leh|shimla/i.test(destLabel)) {
        nightWarning = `You reach ${destLabel} at ${arrivalTime}. Mountain route after dark — leave earlier or halt before Kiratpur.`;
      } else if (firstNightStop) {
        nightWarning = `You reach ${destLabel} at ${arrivalTime}. Night driving after ${firstNightStop.town || firstNightStop.name}.`;
      } else {
        const lastStop = timedStops[timedStops.length - 1];
        nightWarning = lastStop
          ? `You reach ${destLabel} at ${arrivalTime}. Night driving after ${lastStop.town || lastStop.name}.`
          : `You reach ${destLabel} at ${arrivalTime}. Expect night driving on the final stretch.`;
      }
    } else if (isMountain && /manali/i.test(destLabel)) {
      nightWarning = `Mountain advisory: Kiratpur–Manali gorge has narrow blind bends — stay ahead of 17:30 sunset.`;
    }

    // Fuel calculation
    const effMileage = Number(mileage) > 0 ? Number(mileage) : vehicle.mileage;
    const effFuelPrice = Number(fuelPrice) > 0 ? Number(fuelPrice) : vehicle.fuelPrice;
    const fuelUnits = routeData.distanceKm / effMileage;
    const fuelCostRs = Math.round(fuelUnits * effFuelPrice);

    // Honest Pass Savings Comparison (from PDF Page 7)
    const perkValuesDesc = timedStops.map((s) => s.perkValue || 0).sort((a, b) => b - a);
    const totalPerkValue = perkValuesDesc.reduce((a, b) => a + b, 0);
    const totalXp = timedStops.reduce((a, b) => a + (b.xp || 100), 0);

    const passTiers = (window.PSP_DATA && window.PSP_DATA.passTiers) || [];
    const passComparison = passTiers.map((tier) => {
      const coveredCount = tier.maxStops === Infinity ? perkValuesDesc.length : Math.min(tier.maxStops, perkValuesDesc.length);
      const tripSavings = perkValuesDesc.slice(0, coveredCount).reduce((a, b) => a + b, 0);
      const netGain = tripSavings - tier.price;
      const paysForItself = tripSavings > tier.price;
      return {
        ...tier,
        coveredCount,
        tripSavings,
        netGain,
        paysForItself,
        xpEarned: totalXp * (tier.xpMultiplier || 1),
      };
    });

    const profitablePasses = passComparison.filter((p) => p.paysForItself);
    let recommendedPassId = null;
    let passVerdict = '';
    if (profitablePasses.length === 0) {
      passVerdict = `Honest check: total perks on this trip are ₹${totalPerkValue}, which is less than the ₹149 Day Pass. Skip buying a pass for this ride and pay as you go.`;
    } else {
      // Pick highest net gain on this trip
      profitablePasses.sort((a, b) => b.netGain - a.netGain);
      const best = profitablePasses[0];
      recommendedPassId = best.id;
      passVerdict = `The ${best.name} (₹${best.price}) pays back ₹${best.tripSavings} in perks — leaving you ₹${best.netGain} ahead on this trip.`;
    }

    // Drive-matched playlist
    const allPools = (window.PSP_DATA && window.PSP_DATA.playlists) || {};
    const primaryPool = allPools[moodId] || allPools.foodie || [];
    const backupPool = Object.values(allPools).flat();
    const targetSec = Math.max(600, totalDriveMin * 60);
    const playlist = [];
    let accumulatedSec = 0;
    let idx = 0;
    while (accumulatedSec < targetSec && idx < 220) {
      const track = idx < primaryPool.length ? primaryPool[idx] : backupPool[idx % backupPool.length];
      if (!track) break;
      playlist.push({ ...track, index: idx + 1 });
      accumulatedSec += track.durationSec;
      idx++;
    }

    return {
      origin,
      dest,
      highway: routeData.highwayLabel,
      routeSource: routeData.source,
      distanceKm: Math.round(routeData.distanceKm),
      leaveTime,
      arrivalTime,
      driveDurationMin: totalDriveMin,
      driveDurationLabel: formatDuration(totalDriveMin),
      totalDurationMin: totalTripMin,
      totalDurationLabel: formatDuration(totalTripMin),
      fuelUnits: Math.round(fuelUnits * 10) / 10,
      fuelUnit: vehicle.fuelUnit,
      fuelLabel: vehicle.fuelLabel,
      fuelCostRs,
      stops: timedStops,
      totalPerkValue,
      totalXp,
      nightWarning,
      passComparison,
      recommendedPassId,
      passVerdict,
      playlist,
      playlistDurationLabel: formatDuration(Math.round(accumulatedSec / 60)),
      routeCoords: routeData.coordinates,
    };
  }

  window.PSP_ROUTING = {
    haversineKm,
    searchPlaces,
    resolvePlace,
    fetchRoadRoute,
    discoverStopsForRoute,
    buildItinerary,
    formatDuration,
  };
})();
