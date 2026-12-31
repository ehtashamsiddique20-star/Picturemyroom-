import { pageMetadata } from "../seo";
import Breadcrumbs from "../Breadcrumbs";
export const metadata = pageMetadata({ title: "PictureMyRoom Terms of Use", description: "Simple terms for using PictureMyRoom AI room designs and shopping links.", path: "/terms", keywords: ["PictureMyRoom terms"] });
export default function Terms() {
  return (<main className="prose">
    <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Terms", path: "/terms" }]} />
    <h1>Terms of use</h1>
    <p><em>Operated by Picture My Room, Nova Scotia, Canada. Last updated December 31, 2026.</em></p>
    <h2>The service</h2>
    <p>PictureMyRoom redesigns a room photo you provide and shows real products you can buy from retailers. Designs are ideas, not construction plans. Check sizes, colours and fit before you buy.</p>
    <h2>Your photo</h2>
    <p>Only upload photos you have the right to use. Do not upload photos of other people without their permission. Your photo is sent to our design service to make your redesign.</p>
    <h2>Plans and designs</h2>
    <p>Free trial includes 2 designs. A free account includes 1 design a week. Gold includes 100 designs a month. Premium includes 200 designs a month. Allowances reset monthly for Gold and Premium, including yearly billing, and unused designs do not roll over. Gold is CA$25 a month or CA$249 a year. Premium is CA$45 a month or CA$449 a year. Saving and downloads are included with Gold and Premium and are open to every signed in account right now while paid plan activation is being finished. Saved projects stay on the device you saved them on and do not sync to other devices yet.</p>
    <h2>Shopping links</h2>
    <p>Prices and stock are set by retailers and can change. The store page always has the final price. Some links may earn us a commission at no extra cost to you.</p>
    <h2>Fair use</h2>
    <p>Do not misuse the service, try to break design limits, or use designs in a way that breaks the law. Premium includes commercial use of your own designs.</p>
    <h2>Contact</h2>
    <p>Questions: <a href="mailto:contact@picturemyroom.com">contact@picturemyroom.com</a>. See our <a href="/privacy">privacy policy</a> and <a href="/delete-account">account deletion page</a>.</p>
  </main>);
}
