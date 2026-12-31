import { NextRequest, NextResponse } from "next/server";
import {
  PIECE_ORDER,
  aspectRatioFor,
  exactProductLockPrompt,
  renderGuidance,
  type PlanPickInput,
} from "../../shop-logic";
import { detectHotspots } from "../../detect";
import {
  MAX_NANO_BANANA_REFERENCES,
  RenderServiceError,
  referencePrompt,
  resolveRenderEngine,
  selectProductReferences,
  submitBriaExact,
  submitRender,
} from "../../render-multi";
import { finishDesign, reserveDesign } from "../../guardrails";
import { assessStyleCompatibility, roomPreservationPrompt, styleDefinition, stylePrompt, surfacePrompt, transformationPrompt } from "../../style-definitions";
import catalogue from "../../../data/products.json";
import { canonicalPicks } from "../../design-state";

// Allow up to 120s: Seedream gets the first share of the render
// budget, Flux multi the next, single keeps the rest.
export const maxDuration = 120;

// Redesign a room photo via the owner's fal.ai account (FAL_KEY, server-side only).
// Uses FLUX Kontext (image editing): the render keeps the room in the photo and
// restyles it. Polls the queue with a hard cap so a request never hangs.
// When planned products exist, the multi reference endpoint receives the
// room photo plus the hero products' own photos, so the pictured pieces
// match the products the numbered dots open. If that submit is rejected
// for any reason before a successful image, the single image endpoint
// runs once instead. See app/render-multi.ts for the reference cap and
// cost notes.
// NOTE: fal-ai/flux-pro/kontext takes a single "image_url" (NOT "image_urls").
// Sending the plural field makes fal complete instantly with a validation
// error and no image. The plural field belongs to the multi endpoint only.
// The catalogue is bundled with this deployment and does not change
// between requests. Build the available-product index once per warm
// server process instead of filtering and mapping it on every design.
const CATALOGUE_BY_ID = new Map(
  (catalogue as any[])
    .filter((p) => p.available !== false)
    .map((p) => [String(p.id), p])
);

export async function POST(req: NextRequest) {
  const requestStartedAt = Date.now();
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request could not be read. Please try again." }, { status: 400 });
  }
  const { prompt, imageUrl, picks, deviceId, style, roomType, budget, currency, photoWidth, photoHeight, detect, engine } = body ?? {};
  const key = process.env.FAL_KEY;
  if (!key) return NextResponse.json({ error: "The design service is not configured yet." }, { status: 500 });
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000)
    return NextResponse.json({ error: "That design request could not be read. Please try again." }, { status: 400 });
  if (typeof imageUrl !== "string" || !imageUrl)
    return NextResponse.json({ error: "Please add a room photo first." }, { status: 400 });
  const isDataImage = /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imageUrl);
  const isHttpsImage = /^https:\/\//i.test(imageUrl);
  if (!isDataImage && !isHttpsImage)
    return NextResponse.json({ error: "That photo could not be read. Please try a different photo." }, { status: 400 });
  if (imageUrl.length > 6000000)
    return NextResponse.json({ error: "That photo is too large. Please use a smaller photo." }, { status: 413 });
  // Reject expensive engines before any reservation or paid call.
  // Default off protects Tash from accidental US$0.15 to US$0.45 spend.
  if (
    (engine === "nano-banana-pro" || engine === "bria-exact") &&
    process.env.ALLOW_EXPENSIVE_EXACT_TEST !== "1"
  )
    return NextResponse.json(
      { error: "That expensive design test is turned off. Please use the standard design." },
      { status: 403 }
    );

  // Catalogue guidance: each planned real product is named with its
  // colour, material and shape traits and a placement rule, so the
  // pictured item matches the product the tap will open. Exactly one of
  // each planned piece is requested, with no extra competing pieces.
  // Picks are checked against the real catalogue on the server. A pick
  // whose product id is not in the catalogue, whose piece does not
  // match that product, or which is confirmed unavailable, is dropped,
  // and the name, look and colour always come from the catalogue
  // record. That way a numbered dot can only ever open a real planned
  // product that can still be bought, never an invented or dead one,
  // and each piece appears once.
  const styleName = typeof style === "string" && styleDefinition(style) ? style : "";
  const catalogueById = CATALOGUE_BY_ID;
  const seenPieces = new Set<string>();
  const validPicks: PlanPickInput[] = Array.isArray(picks)
    ? picks
        .filter((p: any) => p && typeof p.piece === "string" && PIECE_ORDER.includes(p.piece))
        .map((p: any): PlanPickInput | null => {
          const product =
            typeof p.productId === "string" ? catalogueById.get(p.productId) : undefined;
          if (!product || product.piece !== p.piece) return null;
          if (seenPieces.has(p.piece)) return null;
          seenPieces.add(p.piece);
          const assessment = styleName
            ? assessStyleCompatibility(product, styleName)
            : { claim: "closest" as const, score: 0 };
          return {
            piece: product.piece,
            productId: String(product.id),
            name: product.name,
            look: product.look,
            colour: product.colour,
            // Server recomputes compatibility. Client claim is ignored.
            claim: assessment.claim,
            styleScore: assessment.score,
            imageUrl: typeof product.isolatedImage === "string" ? product.isolatedImage : undefined,
            imageKind: product.imageKind === "isolated" ? "isolated" : product.imageKind === "scene" ? "scene" : "unknown",
          };
        })
        .filter((p): p is PlanPickInput => p !== null)
        .slice(0, PIECE_ORDER.length)
    : [];
  let fullPrompt = `${exactProductLockPrompt(validPicks)} ${roomPreservationPrompt()} ${prompt}`;
  // Strong style identity, added on the server so every client gets it.
  // Naming the style alone produced near identical rooms across styles.
  // The identity block spells out palette, materials, shapes, textiles,
  // lighting and decor, and bans the traits of other styles. Surfaces,
  // room type and budget tier are added too, so walls, floor and
  // curtains change and a bedroom never becomes a living room set.
  const roomName = typeof roomType === "string" && roomType.length <= 40 ? roomType : "Living room";
  const budgetNum =
    typeof budget === "number" && Number.isFinite(budget) && budget > 0 && budget <= 100000
      ? budget
      : null;
  const currencyName = currency === "USD" ? "USD" : "CAD";
  if (styleName) {
    fullPrompt = `${fullPrompt} ${stylePrompt(styleName)} ${transformationPrompt(styleName, roomName, budgetNum, currencyName)}`;
  }
  if (validPicks.length) {
    const lines = validPicks.map((p) => renderGuidance(p));
    fullPrompt =
      `${fullPrompt} Furnish with exactly these numbered pieces and no others of their kind. ` +
      `Do not add a second sofa, armchair, table, lamp, rug, artwork or curtains beyond the ones named here. No duplicate seating and no matching extra armchairs. ` +
      `Exact pieces must copy the exact real product described, with no similar substitute. Closest pieces are generic style pieces and are not exact pictured products. ` +
      lines.join(" ");
  }

  fullPrompt = `${fullPrompt} ${exactProductLockPrompt(validPicks)} ${roomPreservationPrompt()}`;

  // Budget guardrail. Reserve before any paid fal.ai call. This enforces
  // the 20 a day global cap and the exact plan allowance, and fails closed
  // if the counter store cannot be reached.
  const reserveStartedAt = Date.now();
  const reservation = await reserveDesign(req, deviceId);
  console.info(
    `[render] stage=reserve ok=${reservation.ok} reserveMs=${Date.now() - reserveStartedAt} ` +
      `prepareMs=${reserveStartedAt - requestStartedAt} refs=${validPicks.length}`
  );
  if (!reservation.ok) {
    return NextResponse.json(
      { error: reservation.error, code: reservation.code, usage: reservation.usage },
      { status: reservation.status }
    );
  }
  const reservationId = reservation.reservationId;
  const fail = async (error: string, status: number) => {
    const released = await finishDesign(reservationId, "released");
    // Only claim the count back when the release is confirmed. For the
    // owner there is no allowance to give back, so say what is true:
    // no design was counted.
    const suffix = released
      ? reservation.usage.owner
        ? " No design was counted."
        : " Your design count was given back."
      : "";
    return NextResponse.json({ error: `${error}${suffix}`, usage: reservation.usage }, { status });
  };

  // Expensive exact tests are disabled unless the server environment
  // explicitly allows them. The route rejects those engines below
  // before reservation, and this resolver is the second lock.
  const renderEngine = resolveRenderEngine(
    engine,
    reservation.usage.owner === true,
    process.env.ALLOW_EXPENSIVE_EXACT_TEST === "1"
  );
  const useNano = renderEngine === "nano-banana-pro";
  const useBria = renderEngine === "bria-exact";

  const headers = { Authorization: `Key ${key}`, "Content-Type": "application/json" };
  const deadline = Date.now() + (useBria ? 115000 : 110000);
  // Product reference photos for the hero pieces, from available
  // catalogue products only. validPicks already passed the catalogue
  // and availability check above, so a dead or invented product can
  // never become a reference image.
  const refs = selectProductReferences(validPicks, {
    includeClosest: useNano || useBria,
    maxReferences: useNano ? MAX_NANO_BANANA_REFERENCES : undefined,
  });
  // Seedream receives every planned piece reference. Flux multi
  // fallback receives the five hero references, so its prompt maps
  // only the images actually sent. Seedream prompt stays focused:
  // exact product mapping first, then the visitor request, style
  // identity and surfaces, without repeating guidance three times.
  const seedreamRefs = refs.filter((ref) => ref.pick.claim !== "closest");
  const seedreamPrompt = seedreamRefs.length
    ? `${exactProductLockPrompt(validPicks)} ${referencePrompt(seedreamRefs)} Visitor request, subject to exact product lock: ${prompt} ` +
      (styleName
        ? `${stylePrompt(styleName)} ${transformationPrompt(styleName, roomName, budgetNum, currencyName)} `
        : "") +
      validPicks.map((pick) => renderGuidance(pick)).join(" ") +
      ` Furnish with exactly these numbered pieces and no others of their kind. No duplicate seating and no matching extra armchairs. ` +
      `${exactProductLockPrompt(validPicks)} Final lock: same room, camera, walls, windows and doors as Image 1. Only furniture, decor, wall finish, floor finish and curtains may change. Exact product identity wins over style.`
    : fullPrompt;
  // Owner Nano test prompt. Exact identity first and last. Style is
  // surfaces and loose styling only, never furniture shape, colour or
  // material. Every valid planned product reference is mapped by
  // referencePrompt, exactly once, with no duplicate seating.
  const nanoExactLock =
    `Exact product lock: place exactly one of each referenced piece and no duplicate or matching extra copy. ` +
    `Copy each referenced product exactly as photographed, including shape, colour, material, pattern, proportions, legs, arms, edges and details. ` +
    `Never substitute a style inspired version. `;
  const nanoBananaPrompt = refs.length
    ? `${nanoExactLock}${referencePrompt(refs)} Visitor request, subject to exact product lock: ${prompt} ` +
      (styleName
        ? `Use ${styleName} for surfaces and loose styling only. ${surfacePrompt(styleName)} `
        : "") +
      `Furnish with exactly these numbered pieces and no others of their kind. No duplicate seating and no matching extra armchairs. ` +
      `${nanoExactLock}Final lock: same room, camera, walls, windows and doors as Image 1. ` +
      `Only furniture, decor, wall finish, floor finish and curtains may change. Exact product identity wins over style.`
    : fullPrompt;
  const multiPrompt = seedreamRefs.length
    ? `${roomPreservationPrompt()} ${referencePrompt(seedreamRefs.slice(0, 5))} ${fullPrompt}`
    : fullPrompt;
  const emptyRoomPrompt =
    `${roomPreservationPrompt()} Edit this exact photo into the same room completely empty. ` +
    `Remove every movable item: all furniture, seating, tables, rug, lamp, curtains, wall art, plants, decor, boxes, carts, shelving and stored contents. ` +
    `Keep the identical shell, camera, perspective, walls, windows, doors, ceiling, beams, ducts, fixed lights, skirting and floor outline. Do not replace the room, add windows, move openings or change dimensions. ` +
    (styleName ? `Restyle surfaces only for ${styleName}. ${surfacePrompt(styleName)} ` : "") +
    `Override any window dressing instruction: leave windows bare with no curtains. No furniture, no decor, no rug, no lamp, no artwork, no plant and no people. ` +
    `Clean empty ${roomName.toLowerCase()} ready for exact product placement, photorealistic, same light direction. ` +
    `${roomPreservationPrompt()}`;
  const renderStartedAt = Date.now();
  try {
    let outcome;
    if (useBria) {
      try {
        outcome = await submitBriaExact({
          fetchFn: fetch,
          headers,
          emptyRoomPrompt,
          imageUrl,
          aspectRatio: aspectRatioFor(Number(photoWidth) || 0, Number(photoHeight) || 0),
          refs,
          orderedPieces: canonicalPicks(validPicks.map((pick) => ({
            piece: pick.piece,
            productId: pick.productId || "",
            name: pick.name || "",
            look: pick.look || "",
          }))).map((pick) => pick.piece),
          photoWidth: Number(photoWidth) || 0,
          photoHeight: Number(photoHeight) || 0,
          deadlineMs: deadline,
          verifyImageBytes: true,
          log: (message) => console.info(message),
        });
      } catch (briaError) {
        // Honest failure. Tash live test showed an empty room labelled
        // exact, so an unchanged or incomplete Bria embed must never
        // be presented as a finished exact design or quietly replaced.
        console.info("[render] mode=bria-exact stage=failed status=honest-failure");
        return fail(
          "Exact placement could not put every real product into your room, so no exact design was shown. Please use the standard design.",
          502
        );
      }
    } else {
      outcome = await submitRender({
        fetchFn: fetch,
        headers,
        engine: renderEngine,
        nanoBananaPrompt,
        seedreamPrompt,
        multiPrompt,
        singlePrompt: fullPrompt,
        imageUrl,
        aspectRatio: aspectRatioFor(Number(photoWidth) || 0, Number(photoHeight) || 0),
        refs,
        deadlineMs: deadline,
        log: (message) => console.info(message),
      });
    }
    console.info(
      `[render] stage=model-complete mode=${outcome.mode} refs=${outcome.referenceCount} ` +
        `renderMs=${Date.now() - renderStartedAt} totalMs=${Date.now() - requestStartedAt}`
    );
    // Bria numbers come from exact placement coordinates. Never run
    // Florence over a Bria result, even if a placement is missing,
    // because detection could move a number onto the wrong object.
    // For other modes, reservation completion and optional detection
    // are independent, so they run together instead of in sequence.
    const [hotspots] = await Promise.all([
      outcome.mode === "bria-exact"
        ? Promise.resolve(outcome.hotspots ?? [])
        : detect === false
          ? Promise.resolve([])
          : detectHotspots(outcome.imageUrl, validPicks, key, Date.now() + 35000, outcome.width, outcome.height),
      finishDesign(reservationId, "completed"),
    ]);
    console.info(
      `[render] stage=response mode=${outcome.mode} hotspots=${hotspots.length} ` +
        `totalMs=${Date.now() - requestStartedAt}`
    );
    return NextResponse.json({
      image: outcome.imageUrl,
      hotspots,
      imageWidth: outcome.width,
      imageHeight: outcome.height,
      usage: reservation.usage,
      renderMode: outcome.mode,
      referenceCount: outcome.referenceCount,
      // The client must number and shop from the picks the server
      // actually accepted and rendered around, never from its own
      // requested list. A dropped pick can no longer keep a number.
      acceptedPicks: canonicalPicks(
        validPicks.map((pick) => ({
          piece: pick.piece,
          productId: pick.productId || "",
          name: pick.name || "",
          look: pick.look || "",
          colour: pick.colour,
          // Flux multi and single fallback have already failed exact
          // identity in live tests. They may return a useful design,
          // but they cannot keep an exact claim. Seedream and owner
          // Nano exact claims also require that piece reference was
          // actually sent and the product passed style compatibility.
          claim:
            outcome.mode === "bria-exact" &&
            outcome.placements?.some((placement) => placement.productId === pick.productId)
              ? "exact"
              : pick.claim === "exact" &&
                  (outcome.mode === "seedream" || outcome.mode === "nano-banana-pro") &&
                  refs.some((ref) => ref.pick.productId === pick.productId)
                ? "exact"
                : "closest",
          styleScore: pick.styleScore,
        }))
      ),
      referenceProductIds:
        outcome.mode === "bria-exact" && outcome.placements
          ? outcome.placements.map((placement) => placement.productId)
          : refs.map((ref) => ref.pick.productId),
      placements: outcome.placements ?? [],
      embeddedCount: outcome.embeddedCount ?? null,
      cutoutCount: outcome.cutoutCount ?? null,
      briaBatchCount: outcome.briaBatchCount ?? null,
      emptyRoomWidth: outcome.emptyRoomWidth ?? null,
      emptyRoomHeight: outcome.emptyRoomHeight ?? null,
    });
  } catch (err) {
    if (err instanceof RenderServiceError) return fail(err.message, err.status);
    return fail("Could not reach the design service. Please tap Create again.", 502);
  }
}
