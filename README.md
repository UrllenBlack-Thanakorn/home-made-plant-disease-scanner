# Home Made Plant Disease Scanner

React/Vite frontend for a photo-based plant health demo, with a two-mode disease analyzer and Typhoon care recommendations.

## Local development

1. Copy `.env.example` to `.env.local` and add your Pl@ntNet and Typhoon API keys
2. Install dependencies with `npm install`
3. Start the app with `npm run dev`

## Disease analysis modes

`/api/analyze` tries a local PyTorch `.pth` model first when `PLANT_MODEL_PATH` is set and `PLANT_MODEL_MODE=auto` (or `local`). If loading, inference, Python, or the timeout fails, it automatically falls back to Pl@ntNet using `PLANTNET_API_KEY`. Set `PLANT_MODEL_MODE=api` to skip local inference.

The included `model/infer.py` supports TorchScript `.pth` files and `.pth` files containing a complete `torch.nn.Module`. A checkpoint containing only a `state_dict` cannot be inferred without the original model architecture; in that case the API fallback is used. Install the local runtime separately with `torch`, `torchvision`, and `Pillow`, then set `PLANT_MODEL_LABELS` in the same order as the model's output classes.

The browser calls `/api/analyze` for disease candidates and `/api/recommend` for Thai care recommendations. Both API keys are used only by server-side proxies and are never shipped to the client. The local/API decision is handled server-side and is not shown in the demo UI; internal response metadata is retained to make the integration easy to inspect during review.

## Local model vs. Vercel deployment

ในเวอร์ชันที่รันบนเครื่อง (Local) ระบบจะแสดงตัวอย่างการใช้งานโมเดลที่ทีมเทรนเอง โดยโหลดน้ำหนักจากไฟล์ `.pth` และใช้ architecture ที่กำหนดไว้ใน `model/infer.py` ให้ตรงกับ notebook ในโฟลเดอร์ `Train` หากโมเดล local โหลดหรือประมวลผลไม่ได้ ระบบจะ fallback ไปใช้ API ตามที่กำหนดไว้

สำหรับการ deploy ขึ้น Vercel ไม่สามารถนำไฟล์ `.pth` ที่อยู่ในเครื่อง เช่น `custom_homemade_model v1.pth` มาใช้งานโดยตรงได้ เพราะไฟล์ดังกล่าวไม่ได้ถูกส่งขึ้นไปพร้อมกับ `.env.local` และ Node Function ไม่ได้เป็น runtime สำหรับ PyTorch โดยตรง ดังนั้นโปรเจกต์จึงนำ Pl@ntNet API มาเป็น fallback และเป็นตัวอย่างของการเชื่อมต่อ API สำหรับ deployment บน Vercel โดยหน้าเว็บยังคงใช้ flow เดียวกันและไม่แสดงรายละเอียดแหล่งที่มาของผลลัพธ์

## Model versions in `Train`

ผลการทดลองและผลการเทรนของโมเดลแต่ละเวอร์ชันเก็บไว้ในโฟลเดอร์ `Train` โดย notebook แต่ละไฟล์แสดงลำดับการเตรียม dataset, การออกแบบ architecture, การ train, การประเมินผล และการ export checkpoint `.pth`

เวอร์ชันล่าสุดในสายการพัฒนาคือ `Home_Made_Plant_disease_ScannerverFinal.ipynb` ซึ่งใช้ `CustomPlantCNNV3` ที่เพิ่ม Residual Block และ Squeeze-Excitation และใช้ MobileNetV2 ที่ผ่านการปรับปรุงเป็น baseline/teacher เพื่อสอนโมเดลของเราเพิ่มเติมด้วย Knowledge Distillation โมเดลนี้จึงเป็นแนวทางหลักที่ระบบ Local ควรชี้ไปใช้เมื่อมี checkpoint ของ `verFinal` แล้ว

ไฟล์ `custom_homemade_model v1.pth` ที่ใช้ทดสอบในเครื่องปัจจุบันเป็น checkpoint รุ่นเก่าจากสาย Custom CNN เดิม ไม่ใช่ checkpoint ของ `verFinal` โดย `model/infer.py` รองรับรุ่นเก่านี้ไว้เพื่อให้ระบบ Local รันได้ทันที และสามารถขยาย/เปลี่ยน `PLANT_MODEL_PATH` ไปยัง checkpoint ของ `verFinal` ได้เมื่อ export โมเดลรุ่นล่าสุดเรียบร้อย

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` and `OPENTYPHOON_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` and `api/recommend.js` as Serverless Functions and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
