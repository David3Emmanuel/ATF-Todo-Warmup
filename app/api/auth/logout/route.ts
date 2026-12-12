import { route } from "@/lib/http";
import { endSession } from "@/lib/session";

export const POST = route(() => endSession());
