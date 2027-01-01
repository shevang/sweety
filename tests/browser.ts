// Gives React tests a simulated browser. Import it before anything else.
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost:3000/dashboard" });

// React then waits for its updates, so tests see the finished screen.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
