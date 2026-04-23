/* ── Envelope ── */
const envelope  = document.getElementById('envelope');
const heart     = document.getElementById('heart');
const clickText = document.querySelector('.click-text');
let isOpen = false;

heart.addEventListener('click', () => {
    if (!isOpen) {
        envelope.classList.add('open');
        heart.classList.add('opened');
        clickText.classList.add('hide');
        isOpen = true;
        setTimeout(triggerConfetti, 600);
    }
});

function triggerConfetti() {
    const duration   = 3000;
    const animEnd    = Date.now() + duration;
    const defaults   = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
    const rand       = (min, max) => Math.random() * (max - min) + min;

    const iv = setInterval(() => {
        const left = animEnd - Date.now();
        if (left <= 0) return clearInterval(iv);
        const n = 50 * (left / duration);
        confetti({ ...defaults, particleCount: n, origin: { x: rand(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount: n, origin: { x: rand(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
}

/* ────────────────────────────────────────
   ✨ SPARKLE CURSOR TRAIL
──────────────────────────────────────── */
const sparkleCanvas = document.getElementById('sparkle-canvas');
const sCtx          = sparkleCanvas.getContext('2d');
let sparkles        = [];
let mouseX = -100, mouseY = -100;

function resizeSparkle() {
    sparkleCanvas.width  = window.innerWidth;
    sparkleCanvas.height = window.innerHeight;
}
resizeSparkle();
window.addEventListener('resize', resizeSparkle);

document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    // Spawn 2–3 sparkles per move
    for (let i = 0; i < 2 + Math.random(); i++) {
        sparkles.push({
            x: mouseX + (Math.random() - 0.5) * 16,
            y: mouseY + (Math.random() - 0.5) * 16,
            size: Math.random() * 3 + 1.5,
            life: 1,
            decay: 0.015 + Math.random() * 0.02,
            vx: (Math.random() - 0.5) * 1.2,
            vy: (Math.random() - 0.5) * 1.2 - 0.5,
            hue: Math.random() * 60 + 320,  // pink-to-gold range
        });
    }
});

function drawSparkles() {
    sCtx.clearRect(0, 0, sparkleCanvas.width, sparkleCanvas.height);

    for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x    += s.vx;
        s.y    += s.vy;
        s.life -= s.decay;

        if (s.life <= 0) {
            sparkles.splice(i, 1);
            continue;
        }

        sCtx.save();
        sCtx.globalAlpha = s.life;
        sCtx.translate(s.x, s.y);

        // Draw a 4-pointed star sparkle
        const size = s.size * s.life;
        sCtx.fillStyle = `hsla(${s.hue}, 100%, 75%, ${s.life})`;
        sCtx.beginPath();
        for (let p = 0; p < 4; p++) {
            const angle = (p * Math.PI) / 2;
            sCtx.lineTo(Math.cos(angle) * size * 2, Math.sin(angle) * size * 2);
            sCtx.lineTo(Math.cos(angle + Math.PI / 4) * size * 0.5, Math.sin(angle + Math.PI / 4) * size * 0.5);
        }
        sCtx.closePath();
        sCtx.fill();

        // Add glow
        sCtx.shadowColor = `hsla(${s.hue}, 100%, 75%, 0.6)`;
        sCtx.shadowBlur  = size * 3;
        sCtx.fill();

        sCtx.restore();
    }

    // Cap sparkle count for performance
    if (sparkles.length > 120) sparkles = sparkles.slice(-80);

    requestAnimationFrame(drawSparkles);
}
drawSparkles();


/* ── Timeline: scroll-in animations ── */
const timelineItems = document.querySelectorAll('.timeline-item');
const tlObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
            // Stagger each item slightly based on its index in the full list
            const idx = [...timelineItems].indexOf(entry.target);
            entry.target.style.transitionDelay = `${idx * 0.08}s`;
            entry.target.classList.add('visible');
            tlObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });

timelineItems.forEach(item => tlObserver.observe(item));

/* ── Timeline: click-to-reveal (3D Flip) ── */
document.querySelectorAll('.timeline-card-wrapper').forEach(card => {
    card.addEventListener('click', () => {
        if (card.dataset.revealed === 'true') return; // already open
        card.dataset.revealed = 'true';

        // Tiny confetti burst for delight
        const rect = card.getBoundingClientRect();
        const cx = (rect.left + rect.right) / 2 / window.innerWidth;
        const cy = (rect.top + rect.bottom) / 2 / window.innerHeight;
        confetti({
            particleCount: 40,
            spread: 55,
            origin: { x: cx, y: cy },
            colors: ['#ff6b81', '#fecfef', '#a1c4fd', '#c77dff', '#ffd66b'],
            scalar: 0.85,
            zIndex: 9998,
        });
    });
});

/* ────────────────────────────────────────
   🎯 QUIZ LOGIC
──────────────────────────────────────── */
(function () {
    const cards        = document.querySelectorAll('.quiz-card');
    const progressBar  = document.getElementById('quiz-progress');
    const progressText = document.getElementById('quiz-progress-text');
    const quizCards    = document.getElementById('quiz-cards');
    const resultBox    = document.getElementById('quiz-result');
    const resultEmoji  = document.getElementById('result-emoji');
    const resultTitle  = document.getElementById('result-title');
    const resultScore  = document.getElementById('result-score');
    const resultMsg    = document.getElementById('result-msg');
    const retryBtn     = document.getElementById('retry-btn');

    const TOTAL = cards.length;
    let current = 0;
    let score   = 0;

    function updateProgress() {
        const pct = ((current) / TOTAL) * 100;
        progressBar.style.width = pct + '%';
        progressText.textContent = current < TOTAL
            ? `Question ${current + 1} of ${TOTAL}`
            : `All done!`;
    }

    function showResult() {
        quizCards.style.display  = 'none';
        resultBox.style.display  = 'block';
        progressBar.style.width  = '100%';
        progressText.textContent = 'All done!';

        resultScore.textContent = `${score} / ${TOTAL} correct`;

        if (score === TOTAL) {
            resultEmoji.textContent = '🏆';
            resultTitle.textContent = 'Perfect Score!';
            resultMsg.textContent   = 'Kenisha nails it! She knows her people inside out 💕';
            confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 }, colors: ['#ff6b81','#fecfef','#a1c4fd','#c77dff','#ffd66b'] });
        } else if (score >= TOTAL - 1) {
            resultEmoji.textContent = '🌟';
            resultTitle.textContent = 'So close!';
            resultMsg.textContent   = 'Almost perfect! Bauni, Butri, Chotu are proud of you 🥰';
        } else if (score >= Math.floor(TOTAL / 2)) {
            resultEmoji.textContent = '😄';
            resultTitle.textContent = 'Not bad!';
            resultMsg.textContent   = 'You know your people pretty well! Keep hanging out 🎡';
        } else {
            resultEmoji.textContent = '😅';
            resultTitle.textContent = 'Aree yaar!';
            resultMsg.textContent   = 'Spend more time with the gang and try again! 🍦';
        }
    }

    function goToCard(index) {
        cards.forEach(c => c.classList.remove('active'));
        if (index < TOTAL) {
            cards[index].classList.add('active');
        }
        updateProgress();
    }

    function handleOption(btn, card) {
        const allBtns = card.querySelectorAll('.quiz-option');
        const isCorrect = btn.dataset.correct === 'true';

        // Disable all options in this card
        allBtns.forEach(b => b.disabled = true);

        if (isCorrect) {
            btn.classList.add('correct');
            score++;
            // Mini confetti burst
            const rect = btn.getBoundingClientRect();
            confetti({
                particleCount: 55,
                spread: 60,
                origin: {
                    x: (rect.left + rect.right) / 2 / window.innerWidth,
                    y: (rect.top + rect.bottom) / 2 / window.innerHeight
                },
                colors: ['#ff6b81', '#fecfef', '#a1c4fd', '#c77dff', '#ffd66b'],
                scalar: 0.85,
                zIndex: 9998,
            });
        } else {
            btn.classList.add('wrong');
            // Reveal the correct answer(s) in green
            allBtns.forEach(b => {
                if (b.dataset.correct === 'true') b.classList.add('correct');
            });
        }

        // Move to next card after a short delay
        setTimeout(() => {
            current++;
            if (current < TOTAL) {
                goToCard(current);
            } else {
                showResult();
            }
        }, 1100);
    }

    // Attach click listeners to all option buttons
    cards.forEach(card => {
        card.querySelectorAll('.quiz-option').forEach(btn => {
            btn.addEventListener('click', () => handleOption(btn, card));
        });
    });

    // Play Again button
    retryBtn.addEventListener('click', () => {
        current = 0;
        score   = 0;
        resultBox.style.display  = 'none';
        quizCards.style.display  = '';

        // Reset all cards
        cards.forEach(card => {
            card.classList.remove('active');
            card.querySelectorAll('.quiz-option').forEach(btn => {
                btn.classList.remove('correct', 'wrong');
                btn.disabled = false;
            });
        });
        goToCard(0);
    });

    // Initialise
    updateProgress();
})();
