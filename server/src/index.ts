import { createApp } from "./app.js";
import { env } from "./common/config/env.js";

createApp().listen(env.PORT, () => {
  console.log(`השרת רץ על פורט ${env.PORT}`);
});
