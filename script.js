// 1. CONFIGURACIÓN GENERAL
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyjuQb6qBEXoQCYkWSL94r87hFRcO2RIdCRpad7PRPBHrJRGixBOinmcJJN0HfvmrgF7A/exec";
const WEDDING_DATE = new Date("March 22, 2020 11:00:00").getTime();

// Fecha límite RSVP: 22 de marzo de 2027 a las 23:59:59
// Si quieres que cierre al empezar el día 22, cambia "23:59:59" por "00:00:00"
const RSVP_DEADLINE = new Date("March 22, 2020 23:59:59").getTime();

function estaPlazoCerrado() {
    return Date.now() > RSVP_DEADLINE;
}

function mostrarAvisoPlazoCerrado() {
    const cardStart = document.getElementById("rsvp-card-start");
    const form = document.getElementById("rsvpForm");
    const formContainer = document.getElementById("rsvp-form-container");

    if (cardStart) cardStart.style.display = "none";
    if (form) form.style.display = "none";

    const previo = document.getElementById("rsvp-aviso-estado");
    if (previo) previo.remove();

    const aviso = document.createElement("div");
    aviso.id = "rsvp-aviso-estado";
    aviso.style.padding = "40px 24px";
    aviso.style.background = "#4f6d8a";
    aviso.style.borderRadius = "25px";
    aviso.style.boxShadow = "0 10px 30px rgba(0,0,0,0.15)";
    aviso.style.margin = "20px auto";
    aviso.style.maxWidth = "500px";
    aviso.style.textAlign = "center";
    aviso.style.border = "1px solid #D8CFC4";

    aviso.innerHTML = `
        <h2 style="color: #ffffff; margin-bottom: 15px; font-family: 'Playfair Display', serif;">
            Prazo de confirmação encerrado
        </h2>
        <p style="color: #ffffff; font-size: 1.05em; line-height: 1.6;">
            O prazo para confirmar presença terminou no dia <strong>22 de março de 2027</strong>.<br><br>
            Para qualquer questão ou alteração, por favor contacta diretamente os noivos.
        </p>
        <div style="margin-top: 20px; font-size: 2.2em;">💌</div>
    `;

    if (formContainer) {
        formContainer.appendChild(aviso);
        formContainer.style.display = "block";
    }
}

// 2. ANIMACIÓN SCROLL (APARECE SUAVE Y SE MANTIENE VISIBLE)
const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.05,
    rootMargin: "0px 0px -10px 0px"
});

document.querySelectorAll(".fade-in, .section").forEach((section) => {
    observer.observe(section);
});

// --- LÓGICA VESTIMENTA (Galería) ---
function openGallery() {
    document.getElementById("dress-gallery").style.display = "flex";
}

function closeGallery() {
    document.getElementById("dress-gallery").style.display = "none";
}

function closeGalleryOutside(event) {
    if (
        event.target.id === "dress-gallery" ||
        event.target.classList.contains("gallery-content") ||
        event.target.classList.contains("gallery-slide")
    ) {
        closeGallery();
    }
}

// --- LÓGICA TARJETA REGALOS ---
function toggleGiftCard() {
    const card = document.getElementById("gift-card");
    card.classList.toggle("is-flipped");
}

// 3. LÓGICA DE RSVP (Ocultar tarjeta, mostrar form)
function showForm() {
    if (estaPlazoCerrado()) {
        mostrarAvisoPlazoCerrado();
        return;
    }
    const cardStart = document.getElementById("rsvp-card-start");
    const formContainer = document.getElementById("rsvp-form-container");
    if (cardStart) cardStart.style.display = "none";
    if (formContainer) formContainer.style.display = "block";
}

// 4. CUENTA REGRESIVA
function updateCountdown() {
    const now = new Date().getTime();
    const diff = WEDDING_DATE - now;
    if (diff <= 0) {
        document.querySelectorAll(".circle span").forEach(el => el.innerText = "0");
        return;
    }
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    if (document.getElementById("days")) document.getElementById("days").innerText = d;
    if (document.getElementById("hours")) document.getElementById("hours").innerText = h;
    if (document.getElementById("minutes")) document.getElementById("minutes").innerText = m;
    if (document.getElementById("seconds")) document.getElementById("seconds").innerText = s;
}
setInterval(updateCountdown, 1000);
updateCountdown();

// 5. MÚSICA (Autoplay + desbloqueo en gesto Android + botón manual)
const music = document.getElementById("music");
const musicBtn = document.getElementById("music-icon");
const musicImg = document.getElementById("music-img");
let isPlaying = false;
let pausadaPorUsuario = false;
let intentandoPlay = false;
let audioCtx = null;

function actualizarEstadoMusica(reproduciendo) {
    isPlaying = reproduciendo;
    if (musicImg) {
        musicImg.src = isPlaying ? "pause.png" : "play.png";
    }
}

function desbloquearAudioContext() {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            if (!audioCtx) {
                audioCtx = new AudioContextClass();
            }
            if (audioCtx.state === "suspended") {
                audioCtx.resume().catch(() => {});
            }
        }
    } catch (e) {}
}

function quitarListenersInteraccion() {
    document.removeEventListener("pointerdown", activarEnGesto);
    document.removeEventListener("touchstart", activarEnGesto);
    document.removeEventListener("touchmove", activarEnGesto);
    document.removeEventListener("scroll", activarEnGesto);
    document.removeEventListener("click", activarEnGesto);
    document.removeEventListener("keydown", activarEnGesto);
}

async function intentarReproducirMusica(forzarPorUsuario = false) {
    if (!music || isPlaying || intentandoPlay) return;
    if (!forzarPorUsuario && pausadaPorUsuario) return;

    intentandoPlay = true;
    desbloquearAudioContext();

    try {
        if (music.readyState === 0) {
            music.load();
        }
        await music.play();
        actualizarEstadoMusica(true);
        quitarListenersInteraccion();
    } catch (err) {
        actualizarEstadoMusica(false);
    } finally {
        intentandoPlay = false;
    }
}

function activarEnGesto() {
    if (pausadaPorUsuario) {
        quitarListenersInteraccion();
        return;
    }
    intentarReproducirMusica(false);
}

window.addEventListener("DOMContentLoaded", () => {
    if (music) {
        music.preload = "auto";
        music.playsInline = true;
        music.load();
    }
    intentarReproducirMusica(false);
});

document.addEventListener("pointerdown", activarEnGesto, { passive: true });
document.addEventListener("touchstart", activarEnGesto, { passive: true });
document.addEventListener("touchmove", activarEnGesto, { passive: true });
document.addEventListener("scroll", activarEnGesto, { passive: true });
document.addEventListener("click", activarEnGesto, { passive: true });
document.addEventListener("keydown", activarEnGesto);

if (musicBtn && music) {
    musicBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        quitarListenersInteraccion();

        if (!isPlaying) {
            pausadaPorUsuario = false;
            await intentarReproducirMusica(true);
        } else {
            pausadaPorUsuario = true;
            music.pause();
            actualizarEstadoMusica(false);
        }
    });
}

// FUNCIONES AUXILIARES DE CARGA Y AVISO RSVP
function mostrarCargaRsvp(activo) {
    const overlay = document.getElementById("rsvpLoadingOverlay");
    const btn = document.getElementById("btnSubmit");
    if (overlay) {
        overlay.classList.toggle("is-active", Boolean(activo));
        overlay.setAttribute("aria-hidden", activo ? "false" : "true");
    }
    if (btn) {
        btn.disabled = Boolean(activo);
    }
}

function mostrarAvisoEnviadoRsvp() {
    const modal = document.getElementById("rsvpSentModal");
    if (modal) {
        modal.classList.add("is-visible");
    }
}

// 6. LÓGICA RSVP (Carga de datos, bloqueo por fecha/estado y Switch integrado)
document.addEventListener("DOMContentLoaded", () => {
    if (estaPlazoCerrado()) {
        mostrarAvisoPlazoCerrado();
        return;
    }

    const btnCerrar = document.getElementById("btnCerrarAvisoRsvp");
    const modal = document.getElementById("rsvpSentModal");

    if (btnCerrar && modal) {
        btnCerrar.addEventListener("click", () => {
            modal.classList.remove("is-visible");
            location.reload();
        });
    }

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) {
                modal.classList.remove("is-visible");
                location.reload();
            }
        });
    }

    const params = new URLSearchParams(window.location.search);
    const codigo = params.get("codigo") || params.get("guest");

    const switchAlergia = document.getElementById("switchAlergia");
    const campoAlergia = document.getElementById("campoAlergiaTexto");
    const textoAlergia = document.getElementById("textoAlergia");

    if (switchAlergia && campoAlergia && textoAlergia) {
        campoAlergia.style.display = "none";

        switchAlergia.addEventListener("change", function() {
            if (this.checked) {
                campoAlergia.style.display = "block";
                textoAlergia.innerText = "Sim";
            } else {
                campoAlergia.style.display = "none";
                textoAlergia.innerText = "Não";
                if (document.getElementById("alergias")) {
                    document.getElementById("alergias").value = "";
                }
            }
        });
    }

    if (!codigo) return;

    fetch(`${SCRIPT_URL}?codigo=${encodeURIComponent(codigo)}`)
        .then(res => res.json())
        .then(data => {
            if (estaPlazoCerrado()) {
                mostrarAvisoPlazoCerrado();
                return;
            }

            const form = document.getElementById("rsvpForm");
            const cardStart = document.getElementById("rsvp-card-start");
            const formContainer = document.getElementById("rsvp-form-container");
            const estadoActual = (data.confirmado || "").toString().trim().toUpperCase();

            if (estadoActual === "SI CONFIRMADO" || estadoActual === "SI" || estadoActual === "CANCELADO") {
                const esConfirmada = estadoActual === "SI CONFIRMADO" || estadoActual === "SI";

                if (cardStart) cardStart.style.display = "none";
                if (form) form.style.display = "none";

                const previo = document.getElementById("rsvp-aviso-estado");
                if (previo) previo.remove();

                const aviso = document.createElement("div");
                aviso.id = "rsvp-aviso-estado";
                aviso.style.padding = "40px 20px";
                aviso.style.background = "#4f6d8a";
                aviso.style.borderRadius = "25px";
                aviso.style.boxShadow = "0 10px 30px rgba(0,0,0,0.15)";
                aviso.style.margin = "20px auto";
                aviso.style.maxWidth = "500px";
                aviso.style.textAlign = "center";

                aviso.innerHTML = `
                    <h2 style="color: #ffffff; margin-bottom: 15px; font-family: 'Playfair Display', serif;">
                        ${esConfirmada ? "O teu convite foi confirmado!" : "O teu convite foi cancelado"}
                    </h2>
                    <p style="color: #ffffff; font-size: 1.1em; line-height: 1.6;">
                        Qualquer alteração, por favor contacta diretamente os noivos.
                    </p>
                    <div style="margin-top: 20px; font-size: 2.5em;">${esConfirmada ? "🥂" : "✉️"}</div>
                `;

                if (formContainer) {
                    formContainer.appendChild(aviso);
                    formContainer.style.display = "block";
                }
                return;
            }

            document.getElementById("codigo").value = codigo;
            document.getElementById("nombre").value = data.nombre || "Convidado";

            const selectA = document.getElementById("adultos");
            selectA.innerHTML = '<option value="" disabled selected>Seleciona a quantidade...</option>';
            for (let i = 1; i <= data.adultos; i++) {
                let opt = document.createElement("option");
                opt.value = i;
                opt.text = `${i} Adulto${i > 1 ? "s" : ""}`;
                selectA.appendChild(opt);
            }
            let optCancel = document.createElement("option");
            optCancel.value = "0";
            optCancel.text = "Não poderei comparecer (Cancelar) 💍";
            selectA.appendChild(optCancel);

            const divNinos = document.getElementById("contenedorNinosDinamico");
            if (parseInt(data.ninos) > 0) {
                divNinos.innerHTML = `
                    <div class="campo">
                        <label>Crianças Convidadas (${data.ninos} máx)</label>
                        <select id="ninos" class="input-estilo">
                            <option value="0">Não virão crianças</option>
                        </select>
                    </div>
                `;
                const selectN = document.getElementById("ninos");
                for (let j = 1; j <= data.ninos; j++) {
                    let opt = document.createElement("option");
                    opt.value = j;
                    opt.text = `${j} Criança${j > 1 ? "s" : ""}`;
                    selectN.appendChild(opt);
                }
            }

            form.addEventListener("submit", async function(e) {
                e.preventDefault();

                if (estaPlazoCerrado()) {
                    mostrarAvisoPlazoCerrado();
                    return;
                }

                const btn = document.getElementById("btnSubmit");
                const adultosVal = document.getElementById("adultos").value;
                const esCancelado = adultosVal === "0";
                const ninosVal = document.getElementById("ninos") ? document.getElementById("ninos").value : 0;

                btn.disabled = true;
                btn.innerText = "A Enviar...";
                mostrarCargaRsvp(true);

                const formData = {
                    codigo: document.getElementById("codigo").value,
                    nombre: document.getElementById("nombre").value,
                    adultos: adultosVal,
                    ninos: esCancelado ? 0 : ninosVal,
                    alergias: esCancelado ? "Não" : (document.getElementById("switchAlergia").checked ? document.getElementById("alergias").value : "Não"),
                    comentarios: document.getElementById("comentarios").value,
                    confirmacion: esCancelado ? "CANCELADO" : "CONFIRMADO"
                };

                try {
                    await fetch(SCRIPT_URL, {
                        method: "POST",
                        mode: "no-cors",
                        body: JSON.stringify(formData)
                    });

                    mostrarCargaRsvp(false);
                    mostrarAvisoEnviadoRsvp();

                    setTimeout(() => location.reload(), 2500);
                } catch (err) {
                    mostrarCargaRsvp(false);
                    alert("Erro ao enviar. Tente novamente.");
                    btn.disabled = false;
                    btn.innerText = "Confirmar Presença";
                }
            });
        })
        .catch(err => console.error("Error al cargar invitado:", err));
});

function copiarTexto(texto, boton) {
    if (!texto) return;

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(texto).catch(() => copiarFallback(texto));
    } else {
        copiarFallback(texto);
    }

    if (boton) {
        boton.blur();
    }
}

function copiarFallback(texto) {
    const input = document.createElement("textarea");
    input.value = texto;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.focus();
    input.select();
    try {
        document.execCommand("copy");
    } catch (e) {}
    document.body.removeChild(input);
}

// 7. LÓGICA DEL CARRUSEL DE FOTOS (ORDEN ALEATORIO + FLECHAS + AUTOPLAY)
function barajarSlides(elementos) {
    const copia = [...elementos];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

const track = document.getElementById("carouselTrack");
const prevBtn = document.getElementById("carouselPrev");
const nextBtn = document.getElementById("carouselNext");
const dotsContainer = document.getElementById("carouselDots");
const carouselEl = document.querySelector(".photo-carousel");

if (track && prevBtn && nextBtn) {
    // Mezcla las fotos antes de inicializar el carrusel
    const slidesAleatorios = barajarSlides(Array.from(track.children));
    track.innerHTML = "";
    slidesAleatorios.forEach((slide) => track.appendChild(slide));

    const slides = Array.from(track.children);
    let currentIndex = 0;
    let touchStartX = 0;
    let autoPlayTimer = null;

    if (dotsContainer) {
        dotsContainer.innerHTML = "";
    }

    function goToSlide(index) {
        if (!slides.length) return;
        currentIndex = (index + slides.length) % slides.length;
        track.style.transform = `translateX(-${currentIndex * 100}%)`;
    }

    function startAutoPlay() {
        stopAutoPlay();
        if (slides.length > 1) {
            autoPlayTimer = setInterval(() => {
                goToSlide(currentIndex + 1);
            }, 3500);
        }
    }

    function stopAutoPlay() {
        if (autoPlayTimer) {
            clearInterval(autoPlayTimer);
            autoPlayTimer = null;
        }
    }

    function restartAutoPlay() {
        startAutoPlay();
    }

    prevBtn.addEventListener("click", () => {
        goToSlide(currentIndex - 1);
        restartAutoPlay();
    });

    nextBtn.addEventListener("click", () => {
        goToSlide(currentIndex + 1);
        restartAutoPlay();
    });

    if (carouselEl) {
        carouselEl.addEventListener("mouseenter", stopAutoPlay);
        carouselEl.addEventListener("mouseleave", startAutoPlay);
    }

    track.addEventListener("touchstart", (e) => {
        touchStartX = e.touches[0].clientX;
        stopAutoPlay();
    }, { passive: true });

    track.addEventListener("touchend", (e) => {
        const diffX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diffX) > 40) {
            if (diffX < 0) goToSlide(currentIndex + 1);
            else goToSlide(currentIndex - 1);
        }
        restartAutoPlay();
    }, { passive: true });

    goToSlide(0);
    startAutoPlay();
}