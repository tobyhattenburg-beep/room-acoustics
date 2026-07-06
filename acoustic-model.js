// Pure signal-analysis math for Room Acoustics. Browser (window.AcousticModel) and Node (module.exports).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AcousticModel = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // samples: array of amplitudes in [-1, 1]
  function meanAmplitude(samples) {
    if (!samples || !samples.length) return 0;
    var s = 0;
    for (var i = 0; i < samples.length; i++) s += Math.abs(samples[i]);
    return s / samples.length;
  }

  function rms(samples) {
    if (!samples || !samples.length) return 0;
    var s = 0;
    for (var i = 0; i < samples.length; i++) s += samples[i] * samples[i];
    return Math.sqrt(s / samples.length);
  }

  // dBFS from RMS (0 dB = full scale). Silence floors at -100.
  function dbfs(rmsValue) {
    if (!rmsValue || rmsValue <= 0) return -100;
    return Math.max(-100, Math.round(20 * Math.log10(rmsValue) * 10) / 10);
  }

  // Count samples exceeding k× mean amplitude — proxy for resonance spikes/standing waves.
  function anomalyRatio(samples, k) {
    if (!samples || !samples.length) return 0;
    var mean = meanAmplitude(samples);
    if (mean === 0) return 0;
    var thresh = mean * (k || 1.75);
    var count = 0;
    for (var i = 0; i < samples.length; i++) {
      if (Math.abs(samples[i]) > thresh) count++;
    }
    return Math.round((count / samples.length) * 1000) / 1000;
  }

  // Overall room verdict from noise floor dBFS + anomaly ratio.
  function classify(noiseDb, anomaly) {
    var resonant = anomaly > 0.12;
    var noisy = noiseDb > -45;
    if (!noisy && !resonant) return { grade: 'A', label: 'Quiet & even — great for calls and recording' };
    if (!noisy && resonant) return { grade: 'B', label: 'Quiet but echoey — soft furnishings would help' };
    if (noisy && !resonant) return { grade: 'C', label: 'Noisy but even — reduce background sources' };
    return { grade: 'D', label: 'Noisy and echoey — treat the room before recording' };
  }

  // Simple 3-band EQ suggestion mirroring the source engine's logic.
  function eqSuggestion(meanAmp, resonant) {
    return {
      lowDb: meanAmp > 0.6 ? -4.5 : 2.0,
      midDb: 0.0,
      highDb: resonant ? -2.5 : 3.5
    };
  }

  function analyze(samples) {
    var mean = meanAmplitude(samples);
    var noiseDb = dbfs(rms(samples));
    var anomaly = anomalyRatio(samples, 1.75);
    var resonant = anomaly > 0.12;
    return {
      meanAmplitude: Math.round(mean * 1000) / 1000,
      noiseFloorDb: noiseDb,
      anomalyRatio: anomaly,
      resonanceWarning: resonant,
      verdict: classify(noiseDb, anomaly),
      eq: eqSuggestion(mean, resonant)
    };
  }

  return { meanAmplitude: meanAmplitude, rms: rms, dbfs: dbfs, anomalyRatio: anomalyRatio, classify: classify, eqSuggestion: eqSuggestion, analyze: analyze };
}));
