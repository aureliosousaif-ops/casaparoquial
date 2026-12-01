/* ==========================================================================
   CASA PAROQUIAL DE CONCEIÇÃO DO ARAGUAIA — INTERAÇÕES
   Arquivo exclusivo das páginas casaparoquial.html e casaparoquial_en.html.
   JavaScript puro, sem bibliotecas. Nenhum arquivo compartilhado é alterado.
   Efeitos: zoom da capa, título sequencial, brilho dourado, ficha documental,
   máscara de fotos e transições entre seções (CSS + IntersectionObserver).
   ========================================================================== */

(function () {
    'use strict';

    var doc = document;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function onReady(callback) {
        if (doc.readyState === 'loading') {
            doc.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    }

    onReady(function () {
        prepareTitles();       // Text Reveal: quebra títulos em palavras animáveis
        setupReveal();         // Scroll Reveal de seções, cards e fotografias
        setupScrollEffects();  // progresso, voltar ao topo, scroll-spy e paralaxe (um único listener)
        setupTilt();           // profundidade nos cards (apenas ponteiro fino)
        setupAnchors();        // rolagem suave entre seções
        setupLanguage();       // preserva a seção ao trocar PT | EN
        setupLightbox();       // galeria com teclado, botões e fechamento
        setupPins();           // pontos informativos nas fotografias
    });

    /* ----------------------------------------------------------------------
       1. Text Reveal — separa as palavras dos títulos em spans animáveis.
          Sem JavaScript o título permanece como texto simples e legível.
    ---------------------------------------------------------------------- */
    function prepareTitles() {
        var titles = doc.querySelectorAll('.cp-title, .cp-hero__title');

        Array.prototype.forEach.call(titles, function (title) {
            var words = title.textContent.trim().split(/\s+/);
            var isHero = title.classList.contains('cp-hero__title');
            title.textContent = '';

            words.forEach(function (word, index) {
                var span = doc.createElement('span');
                span.className = 'cp-word';
                var delay = isHero ? (130 + index * 85) : (index * 45);
                span.style.setProperty('--cp-word-delay', delay + 'ms');
                span.textContent = word;
                title.appendChild(span);

                if (index < words.length - 1) {
                    title.appendChild(doc.createTextNode(' '));
                }
            });
        });
    }

    /* ----------------------------------------------------------------------
       2. Scroll Reveal — IntersectionObserver com fallback para navegadores
          antigos e para prefers-reduced-motion (conteúdo sempre visível).
    ---------------------------------------------------------------------- */
    function setupReveal() {
        var nodes = Array.prototype.slice.call(doc.querySelectorAll('.cp-reveal'));
        var titles = Array.prototype.slice.call(doc.querySelectorAll('.cp-title, .cp-hero__title'));
        var targets = nodes.concat(titles);

        function isTitle(node) {
            return node.classList.contains('cp-title') || node.classList.contains('cp-hero__title');
        }

        function showAll() {
            targets.forEach(function (node) {
                node.classList.add(isTitle(node) ? 'is-revealed' : 'is-visible');
            });
        }

        if (!('IntersectionObserver' in window) || reducedMotion) {
            showAll();
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) { return; }

                var target = entry.target;
                target.classList.add(isTitle(target) ? 'is-revealed' : 'is-visible');
                observer.unobserve(target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

        targets.forEach(function (node) { observer.observe(node); });
    }

    /* ----------------------------------------------------------------------
       3. Efeitos de rolagem — um único listener passivo + requestAnimationFrame:
          indicador de progresso, botão voltar ao topo, scroll-spy do menu e
          paralaxe discreta do hero, de fotografias selecionadas e do encerramento.
    ---------------------------------------------------------------------- */
    function setupScrollEffects() {
        var progress = doc.querySelector('.cp-progress');
        var toTop = doc.querySelector('.cp-to-top');
        var nav = doc.querySelector('.cp-nav');
        var links = Array.prototype.slice.call(doc.querySelectorAll('.cp-nav .nav-link'));
        var chapterLinks = Array.prototype.slice.call(doc.querySelectorAll('[data-chapter-link]'));
        var sections = Array.prototype.slice.call(doc.querySelectorAll('main section[id]'));
        var hero = doc.querySelector('.cp-hero__bg');
        var closing = doc.querySelector('.cp-closing__bg');
        var parallaxImages = Array.prototype.slice.call(doc.querySelectorAll('.cp-parallax img'));
        var ticking = false;

        function update() {
            var y = window.pageYOffset || doc.documentElement.scrollTop;
            var scrollable = doc.documentElement.scrollHeight - window.innerHeight;
            var navHeight = nav ? nav.offsetHeight : 0;

            // Indicador de progresso de leitura
            if (progress) {
                progress.style.setProperty('--cp-progress', (scrollable > 0 ? (y / scrollable) * 100 : 0) + '%');
            }

            // Botão flutuante de voltar ao topo
            if (toTop) {
                toTop.classList.toggle('is-visible', y > 560);
            }

            // Scroll-spy: destaca no menu a seção atual
            var current = '';
            sections.forEach(function (section) {
                if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) {
                    current = section.id;
                }
            });
            links.forEach(function (link) {
                link.classList.toggle('active', link.getAttribute('href') === '#' + current);
            });
            chapterLinks.forEach(function (link) {
                link.classList.toggle('is-active', link.getAttribute('href') === '#' + current);
            });

            // Paralaxe (desativada com prefers-reduced-motion)
            if (!reducedMotion) {
                if (hero && y < window.innerHeight * 1.2) {
                    hero.style.setProperty('--cp-hero-y', clamp(y * 0.16, 0, 90) + 'px');
                }

                if (closing) {
                    var closingRect = closing.parentElement.getBoundingClientRect();
                    if (closingRect.top < window.innerHeight && closingRect.bottom > 0) {
                        var closingShift = (closingRect.top + closingRect.height / 2 - window.innerHeight / 2) * -0.035;
                        closing.style.setProperty('--cp-close-y', clamp(closingShift, -36, 36) + 'px');
                    }
                }

                parallaxImages.forEach(function (image) {
                    var rect = image.getBoundingClientRect();
                    if (rect.top < window.innerHeight && rect.bottom > 0) {
                        var shift = (rect.top + rect.height / 2 - window.innerHeight / 2) * -0.03;
                        image.parentElement.style.setProperty('--cp-par-y', clamp(shift, -30, 30) + 'px');
                    }
                });
            }

            ticking = false;
        }

        function requestUpdate() {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        }

        window.addEventListener('scroll', requestUpdate, { passive: true });
        window.addEventListener('resize', requestUpdate, { passive: true });

        if (toTop) {
            toTop.addEventListener('click', function () {
                window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
            });
        }

        update();
    }

    /* ----------------------------------------------------------------------
       4. Tilt Effect — leve profundidade nos cards, somente em dispositivos
          com ponteiro preciso e sem preferência por movimento reduzido.
    ---------------------------------------------------------------------- */
    function setupTilt() {
        if (reducedMotion || !finePointer) { return; }

        Array.prototype.forEach.call(doc.querySelectorAll('.cp-card'), function (card) {
            card.addEventListener('mousemove', function (event) {
                var rect = card.getBoundingClientRect();
                var x = (event.clientX - rect.left) / rect.width - 0.5;
                var y = (event.clientY - rect.top) / rect.height - 0.5;

                card.style.transform = 'perspective(900px) rotateX(' + (-y * 4).toFixed(2) +
                    'deg) rotateY(' + (x * 4).toFixed(2) + 'deg) translateY(-4px)';
            });

            card.addEventListener('mouseleave', function () {
                card.style.transform = '';
            });
        });
    }

    /* ----------------------------------------------------------------------
       5. Smooth Scroll — inevita saltos bruscos entre âncoras internas.
    ---------------------------------------------------------------------- */
    function setupAnchors() {
        var nav = doc.querySelector('.cp-nav');
        var navHeight = nav ? nav.offsetHeight : 0;

        Array.prototype.forEach.call(doc.querySelectorAll('a[href^="#"]'), function (link) {
            link.addEventListener('click', function (event) {
                var id = link.getAttribute('href').slice(1);
                var target = doc.getElementById(id);
                if (!target) { return; }

                event.preventDefault();
                window.scrollTo({
                    top: target.getBoundingClientRect().top + window.pageYOffset - navHeight - 12,
                    behavior: reducedMotion ? 'auto' : 'smooth'
                });
                window.history.replaceState(null, '', '#' + id);
            });
        });
    }

    /* ----------------------------------------------------------------------
       6. Alternância PT | EN — preserva o hash da seção equivalente.
    ---------------------------------------------------------------------- */
    function setupLanguage() {
        var sectionIds = ['apresentacao', 'memoria', 'acolhimento', 'galeria', 'preservacao', 'agradecimento', 'topo'];

        Array.prototype.forEach.call(doc.querySelectorAll('[data-lang-target]'), function (link) {
            link.addEventListener('click', function () {
                var hash = window.location.hash.replace('#', '');
                if (sectionIds.indexOf(hash) !== -1) {
                    link.href = link.getAttribute('data-lang-target') + '#' + hash;
                }
            });
        });
    }

    /* ----------------------------------------------------------------------
       7. Lightbox — navegação por botões e teclado, fechamento por ESC e
          clique no fundo, com retorno de foco ao elemento de origem.
    ---------------------------------------------------------------------- */
    function setupLightbox() {
        var lightbox = doc.getElementById('cpLightbox');
        if (!lightbox) { return; }

        var items = Array.prototype.slice.call(doc.querySelectorAll('.cp-gallery-item'));
        var boxImage = doc.getElementById('cpLightboxImg');
        var boxCaption = doc.getElementById('cpLightboxCaption');
        var boxCount = doc.getElementById('cpLightboxCount');
        var closeButton = lightbox.querySelector('.cp-lightbox__close');
        var previousButton = lightbox.querySelector('.cp-lightbox__prev');
        var nextButton = lightbox.querySelector('.cp-lightbox__next');
        var index = 0;
        var lastFocused = null;

        function show(position) {
            index = (position + items.length) % items.length;
            var source = items[index].querySelector('img');
            // Efeito 8 — transição suave entre fotografias
            boxImage.classList.add('is-changing');
            boxImage.onload = function () { boxImage.classList.remove('is-changing'); };
            boxImage.src = source.src;
            if (boxImage.complete) { boxImage.classList.remove('is-changing'); }
            boxImage.alt = source.alt;
            boxCaption.textContent = items[index].getAttribute('data-caption');
            if (boxCount) {
                boxCount.textContent = (index + 1) + ' / ' + items.length;
            }
        }

        function open(position) {
            lastFocused = doc.activeElement;
            show(position);
            lightbox.classList.add('is-open');
            lightbox.setAttribute('aria-hidden', 'false');
            doc.body.classList.add('cp-lb-open');
            closeButton.focus();
        }

        function close() {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            doc.body.classList.remove('cp-lb-open');
            if (lastFocused) { lastFocused.focus(); }
        }

        items.forEach(function (item, position) {
            item.addEventListener('click', function () { open(position); });
        });

        closeButton.addEventListener('click', close);
        previousButton.addEventListener('click', function () { show(index - 1); });
        nextButton.addEventListener('click', function () { show(index + 1); });

        lightbox.addEventListener('click', function (event) {
            if (event.target === lightbox) { close(); }
        });

        doc.addEventListener('keydown', function (event) {
            if (!lightbox.classList.contains('is-open')) { return; }

            if (event.key === 'Escape') { close(); }
            else if (event.key === 'ArrowLeft') { show(index - 1); }
            else if (event.key === 'ArrowRight') { show(index + 1); }
        });
    }

    /* ----------------------------------------------------------------------
        8. Pontos informativos — detalhes visíveis, abertos por clique/toque
           e navegáveis por teclado. Não abrem o lightbox.
    ---------------------------------------------------------------------- */
    function setupPins() {
        var pins = Array.prototype.slice.call(doc.querySelectorAll('.cp-pin'));

        pins.forEach(function (pin) {
            pin.addEventListener('click', function (event) {
                event.stopPropagation();
                var willOpen = pin.getAttribute('aria-expanded') !== 'true';
                pins.forEach(function (other) { other.setAttribute('aria-expanded', 'false'); });
                pin.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            });
        });
    }
})();
