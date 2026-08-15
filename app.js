/**
 * ============================================================================
 * ATELIER BOTANIQUE - ЛОГИКА И ИНТЕРАКТИВ
 * ============================================================================
 */

(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. Состояние приложения
  // --------------------------------------------------------------------------
  const state = {
    totalBunches: 7,
    collectedCount: 0,
    collectedBunchIds: new Set(),
    isAudioPlaying: false,
    isSoundMuted: false,
    audioContext: null,
    ambientSynthGain: null,
    isTransitioning: false,
    activeDrag: null,
    originalPositions: new Map()
  };

  // --------------------------------------------------------------------------
  // 2. DOM Элементы
  // --------------------------------------------------------------------------
  const DOM = {
    introScreen: document.getElementById('introScreen'),
    introBouquetTrigger: document.getElementById('introBouquetTrigger'),
    confettiCanvas: document.getElementById('flowerConfettiCanvas'),
    mainApp: document.getElementById('mainApp'),
    workshopArena: document.getElementById('workshopArena'),
    dropZone: document.getElementById('dropZone'),
    dropHalo: document.getElementById('dropHalo'),
    paperWrapper: document.getElementById('paperWrapper'),
    assembledBouquet: document.getElementById('assembledBouquet'),
    finalRibbon: document.getElementById('finalRibbon'),
    dropHint: document.getElementById('dropHint'),
    collectedCounter: document.getElementById('collectedCounter'),
    progressDots: document.querySelectorAll('.p-dot'),
    flowerBunches: document.querySelectorAll('.flower-bunch'),
    finalCelebration: document.getElementById('finalCelebration'),
    restartBtn: document.getElementById('restartBtn'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    bgAudio: document.getElementById('bgAudio')
  };

  // --------------------------------------------------------------------------
  // 3. Звуковая система (Web Audio API + HTML5 Audio)
  // --------------------------------------------------------------------------
  class SoundManager {
    constructor() {
      this.ctx = null;
      this.isInitialized = false;
      this.synthInterval = null;
    }

    init() {
      if (this.isInitialized) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          state.audioContext = this.ctx;
        }
        this.isInitialized = true;
      } catch (e) {
        console.warn('Web Audio API not supported:', e);
      }
    }

    startMusic() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      // Попытка запустить HTML5 Audio
      if (DOM.bgAudio && !state.isSoundMuted) {
        DOM.bgAudio.volume = 0.45;
        const playPromise = DOM.bgAudio.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            state.isAudioPlaying = true;
          }).catch(() => {
            // Если внешний аудиофайл недоступен, генерируем эмбиент через Web Audio API
            this.startAmbientSynth();
          });
        }
      } else if (!state.isSoundMuted) {
        this.startAmbientSynth();
      }
    }

    toggleMute() {
      state.isSoundMuted = !state.isSoundMuted;
      DOM.soundToggleBtn.classList.toggle('is-muted', state.isSoundMuted);

      if (DOM.bgAudio) {
        DOM.bgAudio.muted = state.isSoundMuted;
      }

      if (state.ambientSynthGain) {
        state.ambientSynthGain.gain.setValueAtTime(
          state.isSoundMuted ? 0 : 0.12,
          this.ctx ? this.ctx.currentTime : 0
        );
      }

      if (!state.isSoundMuted && !state.isAudioPlaying) {
        this.startMusic();
      }
    }

    // Релаксирующий процедурный эмбиент синтезатор (гармоничные колокольчики)
    startAmbientSynth() {
      if (!this.ctx || state.ambientSynthGain) return;
      try {
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(state.isSoundMuted ? 0 : 0.12, this.ctx.currentTime);
        master.connect(this.ctx.destination);
        state.ambientSynthGain = master;

        const scaleNotes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25]; // C major pentatonic
        let noteIndex = 0;

        this.synthInterval = setInterval(() => {
          if (state.isSoundMuted || !this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          
          const freq = scaleNotes[Math.floor(Math.random() * scaleNotes.length)];
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

          gain.gain.setValueAtTime(0, this.ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.08, this.ctx.currentTime + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 3.2);

          osc.connect(gain);
          gain.connect(master);

          osc.start();
          osc.stop(this.ctx.currentTime + 3.3);
          noteIndex++;
        }, 1200);

        state.isAudioPlaying = true;
      } catch (e) {
        console.warn('Synth error', e);
      }
    }

    // Звук успешного помещения цветка в букет (нежный колокольчик)
    playDockChime(index) {
      if (!this.ctx || state.isSoundMuted) return;
      try {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const baseFreqs = [392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
        const freq = baseFreqs[index % baseFreqs.length];

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

        gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.2);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 1.2);
      } catch (e) {}
    }

    // Магический каскад колокольчиков при завершении букета
    playVictoryChime() {
      if (!this.ctx || state.isSoundMuted) return;
      try {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const arpeggio = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        arpeggio.forEach((freq, idx) => {
          setTimeout(() => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.0);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 2.0);
          }, idx * 140);
        });
      } catch (e) {}
    }
  }

  const sound = new SoundManager();

  // --------------------------------------------------------------------------
  // 4. Канвас-анимация «Взрыв цветов и конфетти»
  // --------------------------------------------------------------------------
  class FlowerConfetti {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.isRunning = false;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      this.width = this.canvas.width = window.innerWidth;
      this.height = this.canvas.height = window.innerHeight;
    }

    explode(originX, originY, count = 90) {
      this.resize();
      this.particles = [];
      this.isRunning = true;

      const petalColors = [
        '#f8a5b8', // Розовый
        '#ff8295', // Лососево-розовый
        '#ff4382', // Ярко-розовый (hot pink)
        '#fcd2c7', // Бледно-розовый
        '#ffe4f0', // Розовое кружево
        '#f3bfbc', // Детский розовый
        '#ffffff', // Жемчужно-белый
        '#ffd1dc', // Нежно-розовый
        '#fde047'  // Золотые искорки
      ];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 18;
        const size = 10 + Math.random() * 22;

        this.particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (2 + Math.random() * 5),
          rotation: Math.random() * 360,
          vRot: (Math.random() - 0.5) * 14,
          size: size,
          color: petalColors[Math.floor(Math.random() * petalColors.length)],
          opacity: 1,
          gravity: 0.18 + Math.random() * 0.12,
          friction: 0.965,
          type: Math.random() > 0.4 ? 'petal' : (Math.random() > 0.5 ? 'blossom' : 'sparkle'),
          life: 1.0,
          decay: 0.007 + Math.random() * 0.008
        });
      }

      this.animate();
    }

    animate() {
      if (!this.isRunning) return;
      this.ctx.clearRect(0, 0, this.width, this.height);

      let aliveCount = 0;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.life <= 0) continue;
        aliveCount++;

        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.rotation += p.vRot;
        p.life -= p.decay;
        p.opacity = Math.max(0, p.life);

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate((p.rotation * Math.PI) / 180);
        this.ctx.globalAlpha = p.opacity;

        if (p.type === 'petal') {
          // Рисуем нежный лепесток
          this.ctx.fillStyle = p.color;
          this.ctx.beginPath();
          this.ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
          this.ctx.fill();
        } else if (p.type === 'blossom') {
          // Маленький 5-лепестковый цветок
          this.ctx.fillStyle = p.color;
          for (let petal = 0; petal < 5; petal++) {
            this.ctx.rotate((Math.PI * 2) / 5);
            this.ctx.beginPath();
            this.ctx.ellipse(0, p.size * 0.4, p.size * 0.35, p.size * 0.5, 0, 0, Math.PI * 2);
            this.ctx.fill();
          }
          this.ctx.fillStyle = '#ffffff';
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size * 0.2, 0, Math.PI * 2);
          this.ctx.fill();
        } else {
          // Искрящаяся золотая звездочка
          this.ctx.fillStyle = '#ffe082';
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
          this.ctx.fill();
        }

        this.ctx.restore();
      }

      if (aliveCount > 0) {
        requestAnimationFrame(() => this.animate());
      } else {
        this.isRunning = false;
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }
  }

  const confetti = new FlowerConfetti(DOM.confettiCanvas);

  // --------------------------------------------------------------------------
  // 5. Переход: Клик на букет в прелоадере
  // --------------------------------------------------------------------------
  function handleIntroTrigger(e) {
    if (state.isTransitioning) return;
    state.isTransitioning = true;

    // 1. Запуск звука
    sound.startMusic();

    // 2. Координаты центра букета для взрыва
    const rect = DOM.introBouquetTrigger.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // 3. Запуск эффекта конфетти из цветов
    confetti.explode(centerX, centerY, 110);

    // 4. Анимация плавного исчезновения прелоадера и появление главной страницы
    DOM.introScreen.classList.add('is-hidden');

    setTimeout(() => {
      DOM.mainApp.classList.add('is-visible');
      saveOriginalBunchPositions();
      state.isTransitioning = false;
    }, 600);
  }

  // --------------------------------------------------------------------------
  // 6. Запоминание начальных позиций связок
  // --------------------------------------------------------------------------
  function saveOriginalBunchPositions() {
    DOM.flowerBunches.forEach(bunch => {
      const id = bunch.dataset.bunchId;
      const rect = bunch.getBoundingClientRect();
      state.originalPositions.set(id, {
        top: bunch.style.top || '',
        left: bunch.style.left || '',
        right: bunch.style.right || '',
        bottom: bunch.style.bottom || ''
      });
    });
  }

  // --------------------------------------------------------------------------
  // 7. Drag-and-Drop Движок (Pointer Events для Мыши и Сенсоров)
  // --------------------------------------------------------------------------
  function initDragAndDrop() {
    DOM.flowerBunches.forEach(bunch => {
      bunch.addEventListener('pointerdown', onPointerDown);
    });

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  }

  function onPointerDown(e) {
    // Игнорируем вторичные нажатия или если уже идет перетаскивание
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.currentTarget;
    if (target.classList.contains('is-docked')) return;

    sound.init(); // Активируем аудиоконтекст по клику

    const rect = target.getBoundingClientRect();

    state.activeDrag = {
      element: target,
      id: target.dataset.bunchId,
      slot: target.dataset.slot,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      initialRect: rect,
      parentRect: target.parentElement.getBoundingClientRect()
    };

    target.setPointerCapture(e.pointerId);
    target.classList.add('is-dragging');

    // Перемещаем элемент на абсолютные координаты курсора
    updateDragPosition(e.clientX, e.clientY);
  }

  function onPointerMove(e) {
    if (!state.activeDrag || state.activeDrag.pointerId !== e.pointerId) return;

    updateDragPosition(e.clientX, e.clientY);
    checkDropZoneOverlap(e.clientX, e.clientY);
  }

  function updateDragPosition(clientX, clientY) {
    const drag = state.activeDrag;
    if (!drag) return;

    const parentRect = drag.parentRect;
    const x = clientX - parentRect.left - drag.offsetX;
    const y = clientY - parentRect.top - drag.offsetY;

    drag.element.style.left = `${x}px`;
    drag.element.style.top = `${y}px`;
    drag.element.style.right = 'auto';
    drag.element.style.bottom = 'auto';
  }

  function checkDropZoneOverlap(clientX, clientY) {
    const dropRect = DOM.dropZone.getBoundingClientRect();
    
    // Проверка попадания курсора или центра цветка в зону упаковки
    const isInside = (
      clientX >= dropRect.left - 20 &&
      clientX <= dropRect.right + 20 &&
      clientY >= dropRect.top - 20 &&
      clientY <= dropRect.bottom + 20
    );

    if (isInside) {
      DOM.dropZone.classList.add('drag-over');
    } else {
      DOM.dropZone.classList.remove('drag-over');
    }
  }

  function onPointerUp(e) {
    if (!state.activeDrag || state.activeDrag.pointerId !== e.pointerId) return;
    finishDrag(e.clientX, e.clientY);
  }

  function onPointerCancel(e) {
    if (!state.activeDrag || state.activeDrag.pointerId !== e.pointerId) return;
    finishDrag(null, null, true);
  }

  function finishDrag(clientX, clientY, isCancelled = false) {
    const drag = state.activeDrag;
    if (!drag) return;

    drag.element.classList.remove('is-dragging');
    DOM.dropZone.classList.remove('drag-over');

    const dropRect = DOM.dropZone.getBoundingClientRect();
    const isInside = !isCancelled && clientX !== null && (
      clientX >= dropRect.left - 20 &&
      clientX <= dropRect.right + 20 &&
      clientY >= dropRect.top - 20 &&
      clientY <= dropRect.bottom + 20
    );

    if (isInside) {
      // Успешный дроп в крафтовую упаковку
      dockBunchIntoBouquet(drag.element, drag.slot, drag.id);
    } else {
      // Возврат на исходное место с плавной анимацией
      resetBunchPosition(drag.element, drag.id);
    }

    try {
      drag.element.releasePointerCapture(drag.pointerId);
    } catch (err) {}

    state.activeDrag = null;
  }

  // Сброс цветка на исходную позицию при промахе
  function resetBunchPosition(element, id) {
    const orig = state.originalPositions.get(id);
    if (!orig) return;

    element.style.transition = 'all 0.4s var(--ease-bounce)';
    element.style.left = orig.left;
    element.style.top = orig.top;
    element.style.right = orig.right;
    element.style.bottom = orig.bottom;

    setTimeout(() => {
      element.style.transition = '';
    }, 400);
  }

  // --------------------------------------------------------------------------
  // 8. Помещение связки цветов в букет (с рандомным органичным позиционированием)
  // --------------------------------------------------------------------------
  
  // Базовые ориентиры для гармоничного букета
  const bouquetBaseAnchors = [
    { top: 6, left: 12, angle: -12, z: 2 },
    { top: 2, left: 24, angle: -5, z: 1 },
    { top: 4, left: 36, angle: 10, z: 1 },
    { top: 18, left: 6, angle: -20, z: 3 },
    { top: 16, left: 42, angle: 22, z: 3 },
    { top: 28, left: 16, angle: -8, z: 4 },
    { top: 26, left: 32, angle: 12, z: 5 }
  ];

  function dockBunchIntoBouquet(element, defaultSlot, id) {
    element.classList.add('is-docked');
    state.collectedBunchIds.add(id);
    state.collectedCount = state.collectedBunchIds.size;

    // Клонируем визуал цветка в букет
    const visual = element.querySelector('.bunch-visual').cloneNode(true);
    const bouquetSlotItem = document.createElement('div');
    bouquetSlotItem.className = 'assembled-bunch';
    bouquetSlotItem.setAttribute('data-docked-id', id);

    // Рассчитываем уникальное рандомное органичное положение
    const anchorIndex = (state.collectedCount - 1) % bouquetBaseAnchors.length;
    const anchor = bouquetBaseAnchors[anchorIndex];
    
    const jitterX = (Math.random() - 0.5) * 14; // случайный сдвиг по X (%)
    const jitterY = (Math.random() - 0.5) * 10; // случайный сдвиг по Y (%)
    const randomAngle = anchor.angle + (Math.random() - 0.5) * 24; // случайный наклон (-12..+12 deg)
    const randomScale = 0.96 + Math.random() * 0.16; // случайный масштаб

    const posX = Math.max(2, Math.min(48, anchor.left + jitterX));
    const posY = Math.max(0, Math.min(35, anchor.top + jitterY));

    bouquetSlotItem.style.left = `${posX}%`;
    bouquetSlotItem.style.top = `${posY}%`;
    bouquetSlotItem.style.transform = `rotate(${randomAngle.toFixed(1)}deg) scale(${randomScale.toFixed(2)})`;
    bouquetSlotItem.style.zIndex = anchor.z;

    bouquetSlotItem.appendChild(visual);
    DOM.assembledBouquet.appendChild(bouquetSlotItem);
    DOM.paperWrapper.classList.add('has-flowers');

    // Звуковой отклик
    sound.playDockChime(state.collectedCount);

    // Микро-всплеск блесток на букете
    const dropRect = DOM.dropZone.getBoundingClientRect();
    confetti.explode(
      dropRect.left + dropRect.width / 2 + (Math.random() - 0.5) * 70,
      dropRect.top + dropRect.height * 0.35 + (Math.random() - 0.5) * 70,
      18
    );

    // Обновляем прогресс-бар
    updateProgressUI();

    // Проверяем, завершен ли букет
    if (state.collectedCount >= state.totalBunches) {
      triggerFinalCelebration();
    }
  }

  function updateProgressUI() {
    DOM.collectedCounter.textContent = state.collectedCount;

    DOM.progressDots.forEach((dot, idx) => {
      if (idx < state.collectedCount) {
        dot.classList.add('is-active');
      } else {
        dot.classList.remove('is-active');
      }
    });
  }

  // --------------------------------------------------------------------------
  // 9. Финальная анимация завершения букета и последующее появление надписи
  // --------------------------------------------------------------------------
  function triggerFinalCelebration() {
    // 1. Анимация завязывания золотой ленты и раскрытия букета
    setTimeout(() => {
      DOM.finalRibbon.classList.add('is-tied');
      DOM.paperWrapper.classList.add('bouquet-completed');
      sound.playVictoryChime();

      // Первый праздничный всплеск лепестков
      const centerRect = DOM.paperWrapper.getBoundingClientRect();
      confetti.explode(centerRect.left + centerRect.width / 2, centerRect.top + centerRect.height / 3, 110);
    }, 250);

    // Второй вспомогательный всплеск сияния
    setTimeout(() => {
      const centerRect = DOM.paperWrapper.getBoundingClientRect();
      confetti.explode(centerRect.left + centerRect.width / 2, centerRect.top + centerRect.height / 2, 70);
    }, 1200);

    // 2. И ТОЛЬКО ПОСЛЕ ПОЛНОГО ЗАВЕРШЕНИЯ АНИМАЦИИ (наклон влево, вправо и подъем) появляется надпись
    setTimeout(() => {
      DOM.finalCelebration.classList.add('is-active');
    }, 3100);
  }

  // --------------------------------------------------------------------------
  // 10. Перезапуск / Собрать заново
  // --------------------------------------------------------------------------
  function resetWorkshop() {
    state.collectedCount = 0;
    state.collectedBunchIds.clear();

    DOM.finalCelebration.classList.remove('is-active');
    DOM.finalRibbon.classList.remove('is-tied');
    DOM.paperWrapper.classList.remove('bouquet-completed', 'has-flowers');
    DOM.assembledBouquet.innerHTML = '';

    updateProgressUI();

    DOM.flowerBunches.forEach(bunch => {
      bunch.classList.remove('is-docked', 'is-dragging');
      const id = bunch.dataset.bunchId;
      const orig = state.originalPositions.get(id);
      if (orig) {
        bunch.style.left = orig.left;
        bunch.style.top = orig.top;
        bunch.style.right = orig.right;
        bunch.style.bottom = orig.bottom;
      }
    });
  }

  // --------------------------------------------------------------------------
  // 11. Инициализация событий
  // --------------------------------------------------------------------------
  function init() {
    // Клик на прелоадер (мышь и клавиша Enter/Space)
    DOM.introBouquetTrigger.addEventListener('click', handleIntroTrigger);
    DOM.introBouquetTrigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleIntroTrigger(e);
      }
    });

    // Управление звуком
    DOM.soundToggleBtn.addEventListener('click', () => {
      sound.init();
      sound.toggleMute();
    });

    // Кнопка рестарта
    DOM.restartBtn.addEventListener('click', resetWorkshop);

    // Инициализация Drag & Drop
    initDragAndDrop();

    // Ресайз окна
    window.addEventListener('resize', () => {
      if (state.collectedCount === 0) {
        saveOriginalBunchPositions();
      }
    });
  }

  // Запуск приложения после загрузки DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
