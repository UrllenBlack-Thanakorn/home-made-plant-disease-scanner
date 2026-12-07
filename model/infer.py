"""Run the project's local PyTorch plant model.

The old ``custom_homemade_model.pth`` from Train is a state_dict-only checkpoint,
so the matching CustomPlantCNN architecture is defined here before loading it.
TorchScript and complete ``torch.nn.Module`` checkpoints are supported too.
"""

import argparse
import json
import os
import sys


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--mime", default="image/jpeg")
    args = parser.parse_args()

    try:
        import io
        import torch
        from PIL import Image
        from torchvision import transforms

        raw_image = sys.stdin.buffer.read()
        image = Image.open(io.BytesIO(raw_image)).convert("RGB")
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        # Try TorchScript first, then a serialized module/state_dict. Both are common .pth forms.
        try:
            model = torch.jit.load(args.model, map_location=device)
            checkpoint = None
        except Exception:
            try:
                checkpoint = torch.load(args.model, map_location=device, weights_only=False)
            except TypeError:  # Older PyTorch versions do not have weights_only.
                checkpoint = torch.load(args.model, map_location=device)
            model = checkpoint if callable(checkpoint) else None

        if model is None and isinstance(checkpoint, dict):
            state = checkpoint.get("model_state_dict") or checkpoint.get("model") or checkpoint
            if not isinstance(state, dict) or not state or not all(hasattr(value, "shape") for value in state.values()):
                raise RuntimeError("The .pth checkpoint does not contain a usable state_dict")

            # These definitions mirror the architectures in Train/*.ipynb.
            class CustomPlantCNN(torch.nn.Module):
                def __init__(self, num_classes):
                    super().__init__()
                    self.conv_layers = torch.nn.Sequential(
                        torch.nn.Conv2d(3, 32, 3, padding=1), torch.nn.BatchNorm2d(32), torch.nn.ReLU(), torch.nn.MaxPool2d(2, 2),
                        torch.nn.Conv2d(32, 64, 3, padding=1), torch.nn.BatchNorm2d(64), torch.nn.ReLU(), torch.nn.MaxPool2d(2, 2),
                        torch.nn.Conv2d(64, 128, 3, padding=1), torch.nn.BatchNorm2d(128), torch.nn.ReLU(), torch.nn.MaxPool2d(2, 2),
                        torch.nn.Conv2d(128, 256, 3, padding=1), torch.nn.BatchNorm2d(256), torch.nn.ReLU(), torch.nn.AdaptiveAvgPool2d((4, 4)),
                    )
                    self.fc_layers = torch.nn.Sequential(
                        torch.nn.Flatten(), torch.nn.Linear(256 * 4 * 4, 512), torch.nn.ReLU(),
                        torch.nn.Dropout(0.4), torch.nn.Linear(512, num_classes),
                    )
                def forward(self, x):
                    return self.fc_layers(self.conv_layers(x))

            # The output-layer shape gives the number of classes in the old checkpoint.
            output_weight = next((value for key, value in state.items() if key.endswith("fc_layers.4.weight")), None)
            if output_weight is None:
                raise RuntimeError("This state_dict is not the CustomPlantCNN architecture used by Train")
            model = CustomPlantCNN(int(output_weight.shape[0]))
            model.load_state_dict(state)
            labels = checkpoint.get("class_names", [])
        else:
            labels = []
        if not callable(model):
            raise RuntimeError("This .pth does not contain a callable model or supported state_dict")

        model.eval().to(device)
        preprocess = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])
        with torch.inference_mode():
            output = model(preprocess(image).unsqueeze(0).to(device))
        if isinstance(output, (tuple, list)):
            output = output[0]
        if isinstance(output, dict):
            # Tensors cannot be evaluated as booleans, so select the key explicitly.
            output = output.get("logits") if output.get("logits") is not None else output.get("output")
        if output is None or not hasattr(output, "shape"):
            raise RuntimeError("The model output does not contain logits")

        probabilities = torch.softmax(output.squeeze(), dim=0)
        scores, indexes = torch.topk(probabilities, min(3, probabilities.numel()))
        labels = labels or [label.strip() for label in os.getenv("PLANT_MODEL_LABELS", "").split(",") if label.strip()]
        results = []
        for score, index in zip(scores.tolist(), indexes.tolist()):
            label = labels[index] if index < len(labels) else f"class_{index}"
            results.append({"name": label, "description": label, "score": round(float(score), 6)})
        print(json.dumps({"results": results}, ensure_ascii=False))
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
