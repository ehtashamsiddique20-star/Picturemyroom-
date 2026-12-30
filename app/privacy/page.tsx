import { pageMetadata } from "../seo";
import Breadcrumbs from "../Breadcrumbs";

export const metadata = pageMetadata({
  title: "Privacy Policy and Affiliate Disclosure",
  description: "How PictureMyRoom handles your room photos and data, plus our affiliate disclosure. Product links may earn us a commission at no extra cost to you.",
  path: "/privacy",
  keywords: ["PictureMyRoom privacy policy", "affiliate disclosure", "room photo privacy"],
});

export default function Privacy() {
  return (
    <main className="prose">
      <style>{`.pt{border-collapse:collapse;width:100%;margin:12px 0}.pt th,.pt td{border:1px solid rgba(59,35,20,.18);padding:8px 10px;text-align:left;vertical-align:top;font-size:15px}.shortbox{background:#f4ecdd;border:1px solid rgba(59,35,20,.15);border-radius:20px;padding:16px 18px;margin:18px 0}`}</style>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Privacy", path: "/privacy" }]} />
      <h1>Privacy Policy and Affiliate Disclosure</h1>
      <p><em>Operated by Picture My Room · Effective December 6, 2026 · Last updated December 30, 2026</em></p>
      <p><em>Privacy contact: contact@picturemyroom.com · Nova Scotia, Canada · Website: picturemyroom.com</em></p>
      <p>
        PictureMyRoom is an AI powered interior design service. You upload a photo of a room, the service
        analyses the space and generates redesigned versions of it, and it suggests real furniture and décor
        products from retailers that you can save to shopping lists and favourites or buy through links to
        those retailers. PictureMyRoom offers Free, Gold, and Premium plans. This page has two parts.
        Part A is the Privacy Policy, which explains what personal information we collect, why, who it is
        shared with, how long it is kept, and the rights you have. Part B is the Affiliate Disclosure, which
        explains how affiliate commissions work and what they mean for prices and recommendations.
      </p>
      <div className="shortbox">
        <strong>Affiliate disclosure, in short:</strong> Some links on PictureMyRoom are affiliate links. If you
        buy through them, we may earn a commission from the retailer at no extra cost to you. Prices and stock
        are set by the retailer and may have changed. Part B below has the full details.
      </div>

      <h2>Part A: Privacy Policy</h2>

      <h3>1. Who we are</h3>
      <p>
        PictureMyRoom is operated by Picture My Room (&ldquo;PictureMyRoom&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), a business
        based in Nova Scotia, Canada. This Privacy Policy explains how we collect, use, disclose, and protect
        personal information when you visit picturemyroom.com or use any related service (together, the
        &ldquo;Service&rdquo;). Questions about this policy or your personal information can be sent to our privacy
        contact at contact@picturemyroom.com, or by mail to Picture My Room, Nova Scotia, Canada.
      </p>

      <h3>2. Who this policy covers and the laws that apply</h3>
      <p>
        This policy applies to visitors, registered users, and subscribers in Canada and the United States.
        We aim to handle personal information in line with Canada&rsquo;s Personal Information Protection and
        Electronic Documents Act (PIPEDA) and, where it applies, Québec&rsquo;s Law 25, and with applicable United
        States state privacy laws, including the California Consumer Privacy Act as amended by the California
        Privacy Rights Act (CCPA/CPRA), where they apply. If you are in the United Kingdom or the European
        Economic Area, the parts of this policy that describe your additional rights apply to you as well. If
        a law in your province, state, or country gives you stronger rights than this policy describes, that
        law applies.
      </p>
      <p>
        This policy does not apply to retailer websites or other third party sites you reach through links in
        the Service. Those sites have their own privacy policies, which you should read before buying or
        creating an account there.
      </p>

      <h3>3. Information we collect</h3>
      <p>We collect only the information needed to provide, secure, and improve the Service, as summarised below.</p>
      <table className="pt">
        <thead><tr><th>Category</th><th>Examples</th><th>Main source</th></tr></thead>
        <tbody>
          <tr><td>Account information</td><td>Name, email address, password (stored hashed), plan type, language and country or region</td><td>You, when you register</td></tr>
          <tr><td>Room photos</td><td>Photos of rooms you upload, plus file metadata such as date, dimensions, and device type where present in the file</td><td>You, when you upload media</td></tr>
          <tr><td>AI inputs and outputs</td><td>Style and budget choices, room measurements you enter, generated redesign images, and analysis results such as room type, layout, colours, and detected furniture</td><td>You and the Service</td></tr>
          <tr><td>Shopping activity</td><td>Shopping lists, favourites, saved rooms and designs, products viewed, saved, or clicked, and estimated budgets and totals</td><td>Your use of the Service</td></tr>
          <tr><td>Payment information</td><td>Subscription plan, billing status, and limited payment details such as card brand and last four digits. Full card numbers go to Stripe. See Section 8</td><td>Stripe and your subscription actions</td></tr>
          <tr><td>Device and usage data</td><td>IP address, browser and app version, device type, pages and features used, clicks on affiliate links, crash and performance data</td><td>Your device and cookies or analytics</td></tr>
          <tr><td>Communications</td><td>Support messages, survey answers, and emails you send us, and our replies</td><td>You</td></tr>
        </tbody>
      </table>
      <p>
        Please do not upload or send us government ID, financial account numbers (other than paying through
        Stripe&rsquo;s checkout), health information, or other sensitive information the Service does not ask for.
        We do not need it to redesign a room, and we will delete it if it is sent to us in error where we
        reasonably can.
      </p>

      <h3>4. Room photos and AI processing. Please read carefully</h3>
      <p>
        Room photos are the core of the Service, and they can reveal more than furniture. A room image may
        show people, children, pets, documents, screens, valuables, or the layout and security features of a
        home. This section explains how that media is handled so you can decide what to upload.
      </p>
      <ul>
        <li><strong>What happens when you upload.</strong> Your photo is transmitted to and stored on our service providers&rsquo; systems, analysed by AI models to identify room type, layout, lighting, colours, and existing furniture and objects, and used to generate one or more redesigned images for you.</li>
        <li><strong>Before you upload.</strong> Remove or obscure people, especially children, and also documents, mail, screens showing personal information, medication, valuables, safes, alarm codes, and anything else you would not want processed or stored. Check reflections in mirrors, windows, and screens as well.</li>
        <li><strong>No identification of people.</strong> We do not use uploaded media to identify people, build facial recognition templates, or verify identity. If a person is visible, that image is still processed as part of the room image, which is another reason to remove people before uploading.</li>
        <li><strong>No sale of your media.</strong> We do not sell your uploaded photos, and we do not give them to retailers or affiliate networks as part of product matching. Retailers receive click and purchase attribution data through affiliate links (see Section 7), not your room images.</li>
        <li><strong>AI training.</strong> We do not use your uploaded photos or generated designs to train AI models.</li>
        <li><strong>AI providers.</strong> AI analysis and generation are performed by third party AI service providers acting on our instructions. Those providers process your media to return the analysis or generated image. Our current providers are named in Section 10.</li>
        <li><strong>Generated images.</strong> A generated redesign is a visual concept, not a photograph, a measurement, or professional design, building, or safety advice. Colours, scale, and product appearance in a generated image may differ from reality. Check dimensions, materials, and retailer product details yourself before buying or starting work.</li>
        <li><strong>Your responsibility and rights in media.</strong> Only upload media you have the right to use. If you upload a photo of someone else&rsquo;s home or a rented property, make sure you have permission to share it with us for this purpose.</li>
      </ul>

      <h3>5. How we use personal information</h3>
      <ul>
        <li><strong>To provide the Service:</strong> creating and securing your account, processing uploads, generating redesigns, matching products, and saving your rooms, lists, and favourites.</li>
        <li><strong>To manage subscriptions and payments:</strong> applying Free, Gold, and Premium plan features, processing payments through Stripe when paid plans are in use, and sending billing notices and receipts.</li>
        <li><strong>To support affiliate shopping:</strong> building product links, recording that a click or purchase came from PictureMyRoom so a commission can be attributed, and showing you the products you saved or clicked.</li>
        <li><strong>To communicate with you:</strong> service messages, design ready notices, support replies, and, only where you have agreed or the law allows, marketing about PictureMyRoom. You can opt out of marketing at any time. Service and billing messages will still be sent.</li>
        <li><strong>To improve and protect the Service:</strong> understanding which features are used, fixing errors, testing changes, preventing fraud and abuse, and keeping accounts secure.</li>
        <li><strong>To meet legal duties:</strong> tax, accounting, consumer protection, and other obligations, and responding to lawful requests.</li>
      </ul>
      <p>
        We do not use your personal information for automated decisions that produce legal or similarly
        significant effects on you. Product matching and room analysis are design suggestions you are free to
        accept, change, or ignore.
      </p>

      <h3>6. Legal bases</h3>
      <p>
        In Canada we collect, use, and disclose personal information with consent and for purposes a
        reasonable person would consider appropriate, as PIPEDA requires, subject to legal exceptions. You may
        withdraw consent where consent is the basis, but that may mean we can no longer provide the affected
        feature. For users in the United Kingdom and the European Economic Area, we rely on performance of a
        contract (providing the Service and your subscription), our legitimate interests in running, securing,
        and improving the Service and in earning affiliate commissions, balanced against your rights, your
        consent for Google Analytics and for marketing where consent is required, and legal obligations
        where the law requires processing.
      </p>

      <h3>7. Affiliate links and third party tracking</h3>
      <p>
        Many product links in the Service are affiliate links. When you click one, you leave PictureMyRoom and
        go to a retailer&rsquo;s site through an affiliate network or programme. That network, programme, and the
        retailer can tell that the visit came from PictureMyRoom, usually through a tracking code in the link
        and cookies or similar technology on the retailer&rsquo;s site. They may record the click, the products
        viewed, and any purchase, so a commission can be calculated and paid. See Part B for the full Affiliate
        Disclosure.
      </p>
      <p>
        The affiliate networks and programmes PictureMyRoom uses or is setting up are Skimlinks, which can
        convert ordinary retailer links into affiliate links across many retailers, and direct retailer
        programmes, including Amazon Associates for Amazon.ca and Amazon.com, Wayfair through CJ Affiliate,
        and Walmart Canada through Rakuten Advertising. Not every link uses every network or programme, and the one used can
        change without the link looking any different to you. Each network, programme, and retailer processes
        data under its own privacy policy once you are on its systems.
      </p>
      <ul>
        <li><strong>What is shared on a click:</strong> typically a click identifier, the product or retailer link, the time of the click, and technical data such as IP address, browser, and device. We do not send the retailer your name, email address, or room photos as part of a standard affiliate click.</li>
        <li><strong>What comes back to us:</strong> aggregated or click level reports of clicks, orders, commissions, and returns, which may include order value and product details for purchases attributed to PictureMyRoom, but not your payment card details.</li>
        <li><strong>Your choices:</strong> you can buy the same product by going to the retailer directly instead of using our link, and the price should be the same (see Part B). You can also block or delete cookies in your browser, though affiliate attribution and some site features may then not work.</li>
      </ul>

      <h3>8. Subscriptions and payments through Stripe</h3>
      <p>
        PictureMyRoom offers Free, Gold, and Premium plans. Paid plans are paid through Stripe, our payment
        processor. When you pay, Stripe collects your payment card or other payment details directly. We do
        not receive or store your full card number on our servers. We receive confirmation of payment, your
        plan and billing status, renewal and failure notices, and limited details such as card brand and last
        four digits to help with receipts and support. Stripe processes payment information under its own
        privacy policy and terms. Subscriptions renew as described at checkout until cancelled. Cancellation,
        refund, tax, and trial terms are the ones shown at checkout, and if anything in this section differs
        from the checkout, the checkout governs the purchase and this policy governs the personal information.
      </p>

      <h3>9. Cookies and analytics</h3>
      <p>We, our analytics providers, and affiliate networks use cookies and similar technology (pixels, tags, local storage, and mobile identifiers) on the website and app. We use Google Analytics 4 to count visits and understand which pages and features people use. Google Analytics does not load until you choose &ldquo;Accept analytics&rdquo; in the banner on the website. If you choose &ldquo;Decline&rdquo;, Google Analytics stays off, and PictureMyRoom works as normal either way. When Google Analytics does load, it uses cookies and collects device and usage data, and we ask it to anonymise IP addresses.</p>
      <p>
        Your banner choice is saved in your browser&rsquo;s local storage on that device, so the banner does
        not ask on every visit. The saved choice is not a cookie and it is not sent to Google. You can
        change your choice at any time with the &ldquo;Cookie choices&rdquo; button in the website footer, which
        opens the banner again. Clearing your browser&rsquo;s site data for PictureMyRoom also removes the saved
        choice, and the banner will ask again on your next visit while Google Analytics stays off until you
        accept. If you change from accept to decline, Google Analytics is stopped from sending further data
        from that browser and we delete the Google Analytics cookies we can reach on this site. Data that
        was already sent before you changed your mind is kept as described in Section 12.
      </p>
      <table className="pt">
        <thead><tr><th>Type</th><th>What it does</th><th>Choice</th></tr></thead>
        <tbody>
          <tr><td>Strictly necessary</td><td>Sign in, security, load balancing, remembering privacy choices, and checkout with Stripe</td><td>Always on, because the Service will not work without these</td></tr>
          <tr><td>Functional</td><td>Remembers language, region, saved display choices, and recent rooms</td><td>Can be disabled in your browser or device settings. Some features may not work</td></tr>
          <tr><td>Analytics</td><td>Google Analytics counts visits and feature use and measures performance so we can fix and improve the Service</td><td>Off until you choose &ldquo;Accept analytics&rdquo; in the banner. Declining keeps it off. Change your choice at any time with &ldquo;Cookie choices&rdquo; in the footer, or block analytics cookies in your browser</td></tr>
          <tr><td>Affiliate and attribution</td><td>Records that a click or purchase came from PictureMyRoom, through Skimlinks and network cookies</td><td>The analytics banner does not control this. Block or delete in your browser. Buying direct also avoids it</td></tr>
        </tbody>
      </table>
      <p>
        The banner controls Google Analytics only. It does not switch off strictly necessary technology,
        functional storage, Skimlinks, or affiliate attribution, which are covered by the choices in the
        table above and in Section 7. You can also change your choices at any time in your browser or device
        settings. Browser &ldquo;Do Not Track&rdquo; signals are not currently responded to separately because there
        is no common standard for them. The banner, the footer &ldquo;Cookie choices&rdquo; button, and your browser
        settings are the ways to express that choice. Third party cookies set on retailer sites are
        controlled by those retailers.
      </p>

      <h3>10. Who we share personal information with</h3>
      <p>
        We do not sell your personal information for money. We share it only as described here, and &ldquo;sell&rdquo; and
        &ldquo;share&rdquo; are given the broader meanings those words have under CCPA/CPRA in the notice at the end of
        this section.
      </p>
      <table className="pt">
        <thead><tr><th>Recipient type</th><th>Why they receive it</th></tr></thead>
        <tbody>
          <tr><td>Hosting, storage, and AI providers</td><td>Vercel hosts the website. Supabase provides our database and file storage. fal.ai performs AI image generation and item detection. They process accounts, media, and designs so the Service works</td></tr>
          <tr><td>Stripe</td><td>To process subscription and other payments</td></tr>
          <tr><td>Affiliate networks, programmes, and retailers</td><td>Skimlinks, Amazon Associates, CJ Affiliate, Rakuten Advertising, and the retailer you click through to, for click and purchase attribution</td></tr>
          <tr><td>Analytics and support providers</td><td>To measure use, fix errors, and answer support requests</td></tr>
          <tr><td>Professional advisers and authorities</td><td>Accountants, lawyers, insurers, and courts or regulators where reasonably necessary or legally required</td></tr>
          <tr><td>A buyer or successor</td><td>If the business or Service is sold, merged, or reorganised, subject to safeguards and notice where required</td></tr>
        </tbody>
      </table>
      <p>
        Service providers that process personal information for us are expected, by contract where required,
        to use it only to provide their service to us and to protect it appropriately. Retailers, affiliate
        networks, and other independent businesses you interact with after leaving the Service are responsible
        for their own handling of your information.
      </p>
      <p>
        California notice: in the past 12 months we have disclosed identifiers, internet activity, and
        commercial information, such as affiliate click and purchase attribution data, to affiliate networks
        and retailers for cross context behavioural advertising or targeted advertising purposes as those terms
        may be defined by law. You can opt out by not using affiliate links, by blocking affiliate cookies in
        your browser, and by contacting us at contact@picturemyroom.com. We do not knowingly sell or share the
        personal information of consumers under 16.
      </p>

      <h3>11. Cross border transfers</h3>
      <p>
        PictureMyRoom is based in Canada, but our providers, including hosting, AI, Stripe, analytics, and
        affiliate networks, may process personal information in Canada, the United States, the United Kingdom,
        the European Economic Area, or other countries. Privacy laws in those places may differ from the laws
        where you live, and information may be accessible to courts, law enforcement, and national security
        authorities there. For users in the United Kingdom and the European Economic Area, we will use a lawful
        transfer mechanism where one is required. By using the Service you understand that your information may
        be processed outside your province or country as described here, subject to the safeguards the law
        requires.
      </p>

      <h3>12. How long we keep information: retention and deletion</h3>
      <table className="pt">
        <thead><tr><th>Information</th><th>How long we keep it</th></tr></thead>
        <tbody>
          <tr><td>Account information</td><td>While your account is open, then deleted or de identified within 90 days of closure, except records we must keep by law</td></tr>
          <tr><td>Uploaded photos</td><td>Sent to our image provider to create your design. If you save a project, a copy stays in your browser on that device until you delete it or clear browser data. It is not stored in your account</td></tr>
          <tr><td>Generated designs, lists, and favourites</td><td>Saved projects stay in your browser on the device you saved them on. They do not sync to other devices yet. Delete them in the Studio or clear your browser data to remove them</td></tr>
          <tr><td>Payment and billing records</td><td>Transaction records, not full card numbers, kept for 7 years for tax and accounting, as Canadian law typically requires</td></tr>
          <tr><td>Affiliate click and order reports</td><td>Kept for 24 months for commission reconciliation and fraud checks, then aggregated or deleted</td></tr>
          <tr><td>Support messages</td><td>Kept for 24 months after the matter closes, then deleted or de identified</td></tr>
          <tr><td>Analytics and logs</td><td>Kept for 14 months, then aggregated or deleted</td></tr>
        </tbody>
      </table>
      <p>
        You can delete individual photos, designs, lists, and favourites in the Service where that feature is
        offered, and you can ask us to delete your account and associated personal information by contacting
        contact@picturemyroom.com. We will verify your identity before acting, delete what we are not required
        to keep, and tell you if anything must be retained and why. Deletion from live systems is prompt.
        Copies in encrypted backups are overwritten on the normal backup cycle stated above. Deleting your
        PictureMyRoom account does not delete data a retailer or network holds about a purchase. Contact that
        business directly.
      </p>

      <h3>13. Security</h3>
      <p>
        We use administrative, technical, and organisational safeguards suited to the sensitivity of room
        images and account data, including encryption in transit, access controls, and limiting staff and
        provider access to what is needed. No system is completely secure. Keep your password private, use a
        password you do not reuse elsewhere, and tell us promptly at contact@picturemyroom.com if you think
        your account has been accessed without permission. If a breach creates a real risk of significant
        harm, we will notify affected individuals and regulators as Canadian law requires, and meet any other
        notification duties that apply.
      </p>

      <h3>14. Your rights and choices</h3>
      <ul>
        <li><strong>Access and correction (Canada).</strong> You may ask what personal information we hold about you, where it came from, and who it was disclosed to, and ask for corrections. We will respond within the time PIPEDA and any applicable provincial law require, normally 30 days.</li>
        <li><strong>Deletion and withdrawal of consent.</strong> You may ask for deletion (Section 12) and withdraw consent where consent is the basis for handling your information, subject to legal and contractual limits.</li>
        <li><strong>United Kingdom and European Economic Area.</strong> You have rights to access, rectification, erasure, restriction, portability, and to object to processing, including an absolute right to object to direct marketing. You may complain to the Information Commissioner&rsquo;s Office (ICO). We ask that you contact us first so we can try to resolve the concern.</li>
        <li><strong>United States (including California).</strong> Depending on your state, you may have rights to know and access, delete, correct, obtain a portable copy, and opt out of sale, sharing, or targeted advertising, and not to be discriminated against for exercising them. Use the methods in Section 17. If we deny a request, we will explain why and, where your state law provides, how to appeal.</li>
        <li><strong>Québec.</strong> You may also have rights to de indexing, data portability, and information about automated processing under Law 25. Contact us to exercise them.</li>
        <li><strong>Marketing and cookies.</strong> Unsubscribe from marketing with the link in any marketing email or in account settings, and manage cookies as described in Section 9.</li>
      </ul>
      <p>
        We will not charge a fee for a rights request unless the law allows a fee for an excessive or
        unfounded request, in which case we will explain first. We may need to verify your identity, and we
        will only act on requests from you or someone legally authorised to act for you.
      </p>

      <h3>15. Children&rsquo;s privacy</h3>
      <p>
        The Service is not directed to children and is intended for users who can enter a contract for a home
        design and shopping service. Do not create an account if you are under 13 years old, or under the
        higher minimum age that applies where you live for consenting to data processing. We do not knowingly
        collect personal information from a child below that age. Parents and guardians: please do not upload
        photos in which children are identifiable (see Section 4). If you believe a child has given us personal
        information or appears identifiably in uploaded media, contact us at contact@picturemyroom.com and we
        will delete it promptly where we are required to do so.
      </p>

      <h3>16. Changes to this policy</h3>
      <p>
        We may update this policy as the Service, our providers, or the law changes. We will post the new
        version at picturemyroom.com/privacy with a new &ldquo;Last updated&rdquo; date, and for material changes we will
        give reasonable notice in the Service or by email before the change takes effect where the law
        requires. Continuing to use the Service after an update takes effect means the updated policy applies
        to your information from that date, subject to any consent the law requires us to obtain separately.
      </p>

      <h3>17. Contact us and complaints</h3>
      <p>
        Privacy contact: Picture My Room, Nova Scotia, Canada. Email: contact@picturemyroom.com. Website:
        picturemyroom.com.
      </p>
      <p>
        Please contact us first with any privacy concern. We will investigate and respond. If you are in Canada
        and are not satisfied, you may complain to the Office of the Privacy Commissioner of Canada, or to your
        provincial commissioner where one has jurisdiction, including the Commission d&rsquo;accès à l&rsquo;information
        du Québec. In the United Kingdom you may complain to the ICO. In the United States you may contact your
        state attorney general or privacy regulator. Contact details for those regulators are on their official
        websites and are intentionally not reproduced here so they do not go out of date.
      </p>

      <h2>Part B: Affiliate Disclosure (full version)</h2>
      <p><em>Last updated December 6, 2026 · Applies to picturemyroom.com and the PictureMyRoom app</em></p>
      <div className="shortbox">
        <strong>In short:</strong> PictureMyRoom may earn a commission when you buy through some links on this
        site or app, at no extra cost to you. That is how the Free plan is supported. It never requires you to
        buy anything, and you can always buy the same product directly from the retailer instead.
      </div>

      <h3>How affiliate links work</h3>
      <p>
        Some links to furniture, décor, and other products are affiliate links, and some are not. If you click
        an affiliate link and then buy, in that visit or, for some retailers, within a cookie window
        afterwards, the retailer pays a commission to PictureMyRoom, usually as a percentage of the order value
        excluding taxes, delivery, and returned items. The commission is paid by the retailer out of its own
        margin. It is not added to your price. You should pay the same price whether you arrive through our
        link or go to the retailer directly, except for any offer or promotion that is genuinely exclusive to
        one route, which we will label as such where we know about it.
      </p>

      <h3>Networks and programmes we use</h3>
      <p>
        Affiliate links are provided and tracked through one or more of the following networks and services,
        and through retailers&rsquo; own programmes: Skimlinks; Amazon Associates (Amazon.ca and Amazon.com);
        Wayfair through CJ Affiliate; and Walmart Canada through Rakuten Advertising. Skimlinks can automatically convert ordinary
        retailer links into affiliate links, so a link may become an affiliate link even where the page does
        not label that individual link. Treat every outbound product link as potentially an affiliate link.
      </p>

      <h3>What this does, and does not, change about recommendations</h3>
      <ul>
        <li><strong>Product matching aims at fit first.</strong> Products are suggested because the system judges them a visual and practical match for your room, style, and budget, not because they pay the highest commission. Commission rates differ between retailers and networks and are not shown on product pages.</li>
        <li><strong>No pay for placement unless labelled.</strong> A retailer or brand cannot pay to be presented as the best or closest match without that placement being clearly labelled as sponsored or advertising. Sponsored placements, if ever used, will be labelled where they appear.</li>
        <li><strong>Not every product earns commission.</strong> Some suggested products have no affiliate programme at all. Their inclusion does not earn us anything, and their presence does not mean we endorse the retailer beyond suggesting the product as a match.</li>
        <li><strong>Alternatives are labelled as alternatives.</strong> Where no exact match for an item in a generated design exists, the Service presents the nearest products as alternatives, not as the identical item. Check the retailer&rsquo;s photos, dimensions, materials, and specifications before buying.</li>
      </ul>

      <h3>Prices, availability, and accuracy</h3>
      <p>
        Prices, stock, delivery charges, delivery times, and promotions are set by retailers and change
        frequently. Any price or availability shown in PictureMyRoom, including budget totals for a room, is
        an estimate based on information available at the time it was shown and may be out of date by the time
        you click through. The retailer&rsquo;s price and terms at checkout are the ones that apply. PictureMyRoom
        is not the seller of any retailer product, does not handle delivery or returns for retailer purchases,
        and is not responsible for retailer orders. Contact the retailer for order, delivery, warranty, and
        returns questions.
      </p>

      <h3>Reviews, rankings, and generated designs</h3>
      <p>
        Generated room designs are AI created concepts. A product shown or suggested alongside a design has
        not been physically tested by PictureMyRoom unless a page expressly says so. If PictureMyRoom ever
        publishes reviews, rankings, or best of lists, any affiliate relationship with a featured retailer
        will be covered by this disclosure and, where required, repeated on that page.
      </p>

      <h3>Your choice</h3>
      <p>
        Using an affiliate link is optional and appreciated. It supports the Service at no extra cost to you.
        If you prefer that we earn nothing from a purchase, search for the product on the retailer&rsquo;s site
        directly. Blocking cookies or using private browsing may also prevent attribution, though it may affect
        site features. Questions about this disclosure: contact@picturemyroom.com.
      </p>
      <p>
        This disclosure is intended to meet the United States Federal Trade Commission&rsquo;s endorsement and
        testimonial guidance, Canada&rsquo;s Competition Act and Ad Standards expectations for affiliate
        marketing, and the United Kingdom&rsquo;s ASA CAP Code requirement that advertising be obviously
        identifiable. It does not replace any disclosure a retailer or network requires on a specific
        campaign, which will be added where that campaign appears.
      </p>
      <p><em>This policy is a plain language summary of how the Service actually works. It is not legal advice.</em></p>
    </main>
  );
}
