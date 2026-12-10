import { USE_MOCK } from "../config";
import type { LockerService } from "../types";

const svc: LockerService = USE_MOCK ? require("./mockService") : require("./firebaseService");
export default svc;