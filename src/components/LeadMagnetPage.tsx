import Link from "next/link";
import GuideClip from "@/components/GuideClip";
import GuideSteps from "@/components/GuideSteps";
import GuideToc from "@/components/GuideToc";
import GuideVideoLock from "@/components/GuideVideoLock";
import RelatedGuides from "@/components/RelatedGuides";
import Reveal from "@/components/Reveal";
import ParkSky from "@/components/ParkSky";
import {
  guideOutline,
  leadMagnetCtaHref,
  type GuideBlock,
  type LeadMagnet,
  type LeadMagnetLink,
  type LeadMagnetSection,
} from "@/data/leadMagnets";
import { stripGuideVideos } from "@/data/guideVideoMap";
import { ENROLL_HREF, ENROLL_LABEL } from "@/data/siteCopy";

function groupSections<T extends LeadMagnetSection>(sections: T[]) {
  const groups: Array<
    | { type: "section"; item: T }
    | { type: "flags"; items: T[] }
  > = [];

  for (let i = 0; i < sections.length; i += 1) {
    const current = sections[i];
    const next = sections[i + 1];
    if (current.tone === "green" && next?.tone === "red") {
      groups.push({ type: "flags", items: [current, next] });
      i += 1;
    } else {
      groups.push({ type: "section", item: current });
    }
  }

  return groups;
}

const GUIDE_INLINE_RE = /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;

/** Bold (`**text**`), italics (`*text*`), and internal links (`[label](/path/)`) in guide copy. */
function GuideInline({ text }: { text: string }) {
  GUIDE_INLINE_RE.lastIndex = 0;
  const parts = text.split(GUIDE_INLINE_RE);

  return parts.map((part, index) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link && link[2].startsWith("/")) {
      return (
        <Link key={index} href={link[2]} className="footer-link">
          {link[1]}
        </Link>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function GuideTable({
  table,
}: {
  table: Extract<GuideBlock, { kind: "table" }>;
}) {
  const caption = table.label ?? table.headers.join(", ");

  return (
    <div className="guide-table-wrap">
      <table className="guide-table">
        <caption className={table.label ? undefined : "guide-table-caption-sr"}>
          {caption}
        </caption>
        <thead>
          <tr>
            {table.headers.map((header) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, index) => (
                <td key={`${row[0]}-${index}`}>
                  <GuideInline text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuideBlocks({ blocks }: { blocks: GuideBlock[] }) {
  return blocks.map((block, index) => {
    if (block.kind === "p") {
      return (
        <p key={index} className="guide-copy">
          <GuideInline text={block.text} />
        </p>
      );
    }
    if (block.kind === "ul") {
      return (
        <ul key={index} className="guide-list guide-list-cards">
          {block.items.map((item) => (
            <li key={item}>
              <GuideInline text={item} />
            </li>
          ))}
        </ul>
      );
    }
    if (block.kind === "ol") {
      return (
        <ol key={index} className="guide-list guide-list-numbered">
          {block.items.map((item) => (
            <li key={item}>
              <GuideInline text={item} />
            </li>
          ))}
        </ol>
      );
    }
    if (block.kind === "table") {
      return <GuideTable key={tableKey(block)} table={block} />;
    }
    return (
      <div key={index} className="guide-faq">
        {block.items.map((item) => (
          <div key={item.q} className="guide-faq-item">
            <h3 className="guide-faq-q">{item.q}</h3>
            <p className="guide-copy">
              <GuideInline text={item.a} />
            </p>
          </div>
        ))}
      </div>
    );
  });
}

function tableKey(table: Extract<GuideBlock, { kind: "table" }>) {
  return table.label ?? table.headers.join("|");
}

function isQuickAnswer(paragraph: string) {
  return paragraph.startsWith("**Quick answer:**");
}

function isUpdatedLine(paragraph: string) {
  return /^Updated [A-Z][a-z]+ \d{1,2}, \d{4}\.?$/.test(paragraph);
}

function GuideLedeParagraph({ paragraph }: { paragraph: string }) {
  const copy = (
    <p className={isUpdatedLine(paragraph) ? "guide-updated" : "guide-copy"}>
      <GuideInline text={paragraph} />
    </p>
  );
  if (!isQuickAnswer(paragraph)) return copy;
  return <div className="guide-quick-answer">{copy}</div>;
}

function GuideLink({ link }: { link: LeadMagnetLink }) {
  const className = link.href === "/contact/" ? "btn" : "footer-link";
  const isFile = /\.pdf$/i.test(link.href);

  if (isFile) {
    return (
      <a href={link.href} className={className} download>
        {link.label}
      </a>
    );
  }

  return (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

function GuideSection({ section }: { section: LeadMagnetSection & { id?: string } }) {
  const listClass = section.tone
    ? "guide-list guide-flag-list"
    : section.bullets
      ? "guide-list guide-list-cards"
      : "guide-list";
  const aliasIds = (section.aliasIds ?? []).map((id) => id.trim()).filter(Boolean);
  const [primaryAlias, ...extraAliases] = aliasIds;

  return (
    <section
      id={primaryAlias}
      className={`guide-section${section.tone ? ` guide-flag guide-flag-${section.tone}` : ""}${
        primaryAlias ? " guide-toc-target" : ""
      }`}
    >
      {extraAliases.map((alias) => (
        <span key={alias} id={alias} className="guide-toc-target" />
      ))}
      <h2 id={section.id} className="ui-title ui-title-sm guide-toc-target">
        {section.heading}
      </h2>
      {section.blocks?.length ? (
        <GuideBlocks blocks={section.blocks} />
      ) : (
        <>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="guide-copy">
              {paragraph}
            </p>
          ))}
          {section.bullets ? (
            <ul className={listClass}>
              {section.bullets.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          ) : null}
          {section.numbered ? (
            <ol className="guide-list guide-list-numbered">
              {section.numbered.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          ) : null}
          {section.links ? (
            <ul className="guide-links">
              {section.links.map((link) => (
                <li key={link.href}>
                  <GuideLink link={link} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </section>
  );
}

function MagnetCta({ magnet }: { magnet: LeadMagnet }) {
  const href = leadMagnetCtaHref(magnet);
  if (magnet.ctaHref) {
    return (
      <Link href={href} className="btn">
        {magnet.cta}
      </Link>
    );
  }
  return (
    <a href={href} className="btn">
      {magnet.cta}
    </a>
  );
}

/** One landing page shape for every free lead magnet. */
export default function LeadMagnetPage({ magnet }: { magnet: LeadMagnet }) {
  const isLongForm = Boolean(magnet.sections?.length);
  const outline = guideOutline(magnet);
  const groups = groupSections(outline.sections);
  const showToc = outline.toc.length > 0;
  const lede = magnet.lede ?? [];
  const hoistOpening = lede.some(isQuickAnswer) && lede.some(isUpdatedLine);
  const opening = hoistOpening
    ? lede.filter((paragraph) => isQuickAnswer(paragraph) || isUpdatedLine(paragraph))
    : [];
  const bodyLede = hoistOpening
    ? lede.filter((paragraph) => !isQuickAnswer(paragraph) && !isUpdatedLine(paragraph))
    : lede;

  return (
    <ParkSky tone="park">
      <article className={`park-page magnet-page${showToc ? " has-toc" : ""}`}>
        <Reveal className="guide-hero">
          <p className="text-base font-semibold text-blue-dark">
            <Link href="/guides/" className="hover:underline">
              ← Free guides
            </Link>
          </p>
          <div className="magnet-page-card">
            <div className={`magnet-card-art${magnet.art ? " is-photo" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={magnet.art ?? magnet.icon}
                alt={magnet.artAlt ?? ""}
                width={magnet.art ? 900 : 88}
                height={magnet.art ? 1200 : 88}
              />
            </div>
            <p className="magnet-card-kicker">{magnet.kicker}</p>
          </div>
          <h1 className="ui-title ui-title-lg">{magnet.title}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">{magnet.note}</p>
          {opening.length ? (
            <div className="guide-opening">
              {opening.map((paragraph) => (
                <GuideLedeParagraph key={paragraph} paragraph={paragraph} />
              ))}
            </div>
          ) : null}
          {magnet.introVideo ? (
            <GuideClip src={magnet.introVideo} label="Welcome to the band routine" />
          ) : null}
          <ul className="bb-chip-row">
            {(magnet.tags ?? [
              magnet.topic,
              "Ages 8–16",
              magnet.videoGate ? "Sign in for clips" : "Free",
            ]).map((tag) => (
              <li key={tag} className="bb-chip">
                {tag}
              </li>
            ))}
          </ul>
          <div className="home-cta-row">
            <MagnetCta magnet={magnet} />
          </div>
        </Reveal>

        {showToc ? <GuideToc items={outline.toc} /> : null}

        <div className="guide-body">
        {bodyLede.length ? (
          <div className="guide-lede">
            {bodyLede.map((paragraph) => (
              <GuideLedeParagraph key={paragraph} paragraph={paragraph} />
            ))}
          </div>
        ) : null}
        {magnet.steps?.length ? (
          <Reveal delayMs={30}>
            <GuideSteps steps={magnet.steps} />
          </Reveal>
        ) : null}

        {magnet.routines?.length ? (
          magnet.videoGate ? (
            <GuideVideoLock slug={magnet.slug} routines={stripGuideVideos(outline.routines)} />
          ) : (
            outline.routines.map((routine, index) => (
              <Reveal key={routine.heading} delayMs={40 + index * 20} className="guide-routine">
                <h2 id={routine.id} className="ui-title ui-title-sm guide-toc-target">
                  {routine.heading}
                </h2>
                {routine.note ? <p className="guide-copy">{routine.note}</p> : null}
                <GuideSteps steps={routine.steps} titleTag="h3" />
              </Reveal>
            ))
          )
        ) : null}

        {groups.map((group, index) =>
          group.type === "flags" ? (
            <div key={group.items.map((item) => item.heading).join("-")} className="guide-flag-row">
              {group.items.map((item, flagIndex) => (
                <Reveal key={item.heading} delayMs={20 + (index + flagIndex) * 20}>
                  <GuideSection section={item} />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal key={group.item.heading} delayMs={20 + index * 20}>
              <GuideSection section={group.item} />
            </Reveal>
          ),
        )}

        {isLongForm ? null : (
          <Reveal delayMs={50} className="magnet-page-cta">
            <p className="text-base text-ink-soft">Want to hop on a field, not just read the sheet?</p>
            <Link href={ENROLL_HREF} className="btn">
              {ENROLL_LABEL}
            </Link>
          </Reveal>
        )}

        <RelatedGuides slug={magnet.slug} />
        </div>
      </article>
    </ParkSky>
  );
}
