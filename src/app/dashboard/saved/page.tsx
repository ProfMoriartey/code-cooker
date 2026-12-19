import { getUserQrCodes } from "~/app/actions/qr-codes";
import { SavedQrCodes } from "~/components/dashboard/saved-qr-codes";

export const metadata = { title: "QR codes" };

export default async function SavedQrCodesPage() {
  return <SavedQrCodes initialCodes={await getUserQrCodes()} />;
}
