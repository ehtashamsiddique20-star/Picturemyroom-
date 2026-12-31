import { pageMetadata } from "../seo";
import Breadcrumbs from "../Breadcrumbs";
export const metadata = pageMetadata({ title: "Delete Your PictureMyRoom Account", description: "How to delete your PictureMyRoom account and what data is removed.", path: "/delete-account", keywords: ["delete PictureMyRoom account"] });
export default function DeleteAccount() {
  return (<main className="prose">
    <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Delete account", path: "/delete-account" }]} />
    <h1>Delete your PictureMyRoom account</h1>
    <p>You can delete your account inside the PictureMyRoom Android app. Open Profile, sign in, tap Delete my account, then confirm.</p>
    <p>You can also email <a href="mailto:contact@picturemyroom.com">contact@picturemyroom.com</a> from the email address on your account and ask us to delete it. We will confirm when it is done.</p>
    <h2>What is deleted</h2>
    <p>Your sign in account, plan record and account data held by PictureMyRoom are deleted. Saved rooms stored on your phone are removed by the app when you delete from inside the app. You can also remove them by deleting the rooms or uninstalling the app.</p>
    <h2>What may be kept</h2>
    <p>We may keep records we must keep by law, such as payment and tax records held by our payment provider. Anonymous counts that cannot identify you may remain.</p>
    <p>Deleting your account does not cancel a paid plan bought outside the app. Cancel that plan first with the provider you paid, then delete your account.</p>
  </main>);
}
