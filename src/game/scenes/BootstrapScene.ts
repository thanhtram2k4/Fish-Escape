import Phaser from "phaser";
import { updateTestBridge } from "../core/TestBridge";

export class BootstrapScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootstrapScene" });
  }

  create(): void {
    updateTestBridge("BootstrapScene", true);
    this.scene.start("PreloadScene");
  }
}
