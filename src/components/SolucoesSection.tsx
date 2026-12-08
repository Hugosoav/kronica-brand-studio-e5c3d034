import { useCallback, useEffect, useRef, useState } from "react";
import RevealOnScroll from "@/components/RevealOnScroll";
import AnimatedText from "@/components/AnimatedText";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useLocale } from "@/hooks/use-locale";

type Item = { numero: string; title: string; desc: string; tags: readonly string[] };

// Caixa de uma solução (carrossel horizontal)
const SolucaoCard = ({ item, deliveriesLabel }: { item: Item; deliveriesLabel: string }) => (
  <article
    data-card
    className="flex w-[84%] shrink-0 snap-start flex-col rounded-lg border border-foreground/40 p-6 sm:w-[440px] md:p-8 lg:w-[540px]"
  >
    <span className="text-sm font-light tabular-nums text-foreground/80">{item.numero}</span>
    <h3 className="mt-16 text-2xl font-light text-foreground md:mt-20 md:text-3xl">{item.title}</h3>
    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
    <div className="mt-auto pt-8">
      <span className="sr-only">{deliveriesLabel}</span>
      <div className="flex flex-wrap gap-2">
        {item.tags.map((tag) => (
          <span key={tag} className="rounded-full border border-foreground/40 px-3 py-1 text-xs text-foreground/90">
            {tag}
          </span>
        ))}
      </div>
    </div>
  </article>
);

// Carrossel: arrasta com o mouse ou o dedo, setas e pontos de posição
const Carrossel = ({ items, deliveriesLabel }: { items: readonly Item[]; deliveriesLabel: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0 });
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });
  const reduceMotion = useReducedMotion();

  const step = () => {
    const el = ref.current;
    const card = el?.querySelector<HTMLElement>("[data-card]");
    if (!el || !card) return 0;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    return card.offsetWidth + gap;
  };

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const s = step();
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 });
    if (s > 0) setIndex(el.scrollLeft >= max - 2 ? items.length - 1 : Math.min(items.length - 1, Math.round(el.scrollLeft / s)));
  }, [items.length]);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const go = (dir: 1 | -1) => {
    ref.current?.scrollBy({ left: dir * step(), behavior: reduceMotion ? "auto" : "smooth" });
  };

  const goTo = (i: number) => {
    ref.current?.scrollTo({ left: i * step(), behavior: reduceMotion ? "auto" : "smooth" });
  };

  // Arrastar com o mouse (no toque, a rolagem nativa já funciona)
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { active: true, moved: false, startX: e.clientX, startLeft: ref.current.scrollLeft };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active || !ref.current) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 3) d.moved = true;
    ref.current.scrollLeft = d.startLeft - dx;
  };
  const endDrag = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    setDragging(false);
    // volta a "encaixar" na caixa mais próxima
    const s = step();
    if (s > 0 && ref.current) {
      ref.current.scrollTo({ left: Math.round(ref.current.scrollLeft / s) * s, behavior: reduceMotion ? "auto" : "smooth" });
    }
  };

  return (
    <div>
      <div
        ref={ref}
        onScroll={update}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={`flex select-none items-stretch gap-4 overflow-x-auto pb-1 [scrollbar-width:none] md:gap-6 [&::-webkit-scrollbar]:hidden ${
          dragging ? "cursor-grabbing snap-none" : "cursor-grab snap-x snap-mandatory"
        }`}
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {items.map((item) => (
          <SolucaoCard key={item.title} item={item} deliveriesLabel={deliveriesLabel} />
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <div className="flex items-center gap-2" role="tablist">
          {items.map((item, i) => (
            <button
              key={item.title}
              onClick={() => goTo(i)}
              aria-label={item.title}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? "w-2 bg-foreground" : "w-2 bg-foreground/30 hover:bg-foreground/60"}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => go(-1)}
            disabled={edges.start}
            aria-label="Anterior"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-foreground/60 text-foreground transition-opacity hover:bg-foreground hover:text-background disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => go(1)}
            disabled={edges.end}
            aria-label="Próxima"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-foreground/60 text-foreground transition-opacity hover:bg-foreground hover:text-background disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-foreground"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// withTopBorder: linha acima da seção (mantida no Sobre, removida na home)
const SolucoesSection = ({ withTopBorder = true, withCta = true }: { withTopBorder?: boolean; withCta?: boolean }) => {
  const { t } = useLocale();
  const s = t.sobre;

  return (
    <section className={`py-12 md:py-16 ${withTopBorder ? "border-t border-border" : ""}`}>
      <div className="container mx-auto">
        <div className="flex items-end justify-between mb-10 md:mb-12">
          <div>
            <RevealOnScroll>
              <span className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4 block">{s.whatWeDo}</span>
            </RevealOnScroll>
            <AnimatedText as="h2" className="text-3xl md:text-4xl lg:text-5xl font-light leading-tight" splitBy="words" delay={0.05}>
              {s.solutions}
            </AnimatedText>
          </div>
          <RevealOnScroll direction="right" delay={0.1}>
            <Link to="/contato" className="hidden md:inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group">
              {s.requestProposal}
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>
          </RevealOnScroll>
        </div>

        <RevealOnScroll>
          <Carrossel items={s.solutionsList} deliveriesLabel={s.deliveries} />
        </RevealOnScroll>

        {withCta && (
        <RevealOnScroll direction="up" className="mt-16 md:mt-20 text-center">
          <Link
            to="/contato"
            className="inline-flex items-center gap-2 border border-foreground/30 hover:border-foreground text-base text-foreground px-10 py-4 rounded-full transition-all duration-300 hover:bg-foreground hover:text-background group"
          >
            {s.ctaLabel}
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </RevealOnScroll>
        )}
      </div>
    </section>
  );
};

export default SolucoesSection;
