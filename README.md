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

ในเวอร์ชันที่รันบนเครื่อง (Local) ระบบรองรับการแสดงตัวอย่างการใช้งานโมเดลที่ทีมเทรนเอง โดยโหลดน้ำหนักจากไฟล์ `.pth` และใช้ architecture ที่กำหนดไว้ใน `model/infer.py` ให้ตรงกับ notebook ในโฟลเดอร์ `Train` อย่างไรก็ตาม `.pth` เป็นไฟล์เสริมสำหรับการทดลองภายใน ไม่ใช่ไฟล์ที่ผู้ใช้จำเป็นต้องมีเพื่อเปิดดูเดโม หากไม่มีไฟล์โมเดล ระบบจะใช้ API เป็น fallback โดยอัตโนมัติ

สำหรับการ deploy ขึ้น Vercel โปรเจกต์จึงออกแบบให้ API เป็น fallback และเป็นเส้นทางที่ใช้แสดงตัวอย่าง deployment เป็นหลัก ไฟล์ `.pth` จากเครื่องไม่จำเป็นต้องอัปขึ้น repository หรือ Vercel เพราะเป็นไฟล์ binary ขนาดใหญ่และโดยทั่วไปไม่นิยมเก็บไว้ใน source repository อีกทั้ง Node Function ไม่ได้เป็น runtime สำหรับ PyTorch โดยตรง หากต้องการใช้โมเดล local ในภายหลัง ผู้พัฒนาสามารถ export checkpoint จาก notebook แล้วกำหนด `PLANT_MODEL_PATH` เพิ่มเองได้ โดยไม่กระทบการทำงานของเดโม API หน้าเว็บยังคงใช้ flow เดียวกันและไม่แสดงรายละเอียดแหล่งที่มาของผลลัพธ์

## Model versions in `Train`

ผลการทดลองและผลการเทรนของโมเดลแต่ละเวอร์ชันเก็บไว้ในโฟลเดอร์ `Train` โดย notebook แต่ละไฟล์แสดงลำดับการเตรียม dataset, การออกแบบ architecture, การ train, การประเมินผล และการ export checkpoint `.pth`

เวอร์ชันล่าสุดในสายการพัฒนาคือ `Home_Made_Plant_disease_ScannerverFinal.ipynb` ซึ่งใช้ `CustomPlantCNNV3` ที่เพิ่ม Residual Block และ Squeeze-Excitation และใช้ MobileNetV2 ที่ผ่านการปรับปรุงเป็น baseline/teacher เพื่อสอนโมเดลของเราเพิ่มเติมด้วย Knowledge Distillation โมเดลนี้เป็นแนวทางหลักสำหรับการ train/export รุ่นถัดไป แต่ไม่จำเป็นต้อง export ใหม่เพื่อเปิดดูหรือ deploy เดโมในครั้งนี้ เพราะระบบมี API fallback รองรับอยู่แล้ว

ไฟล์ `.pth` ที่ใช้ทดสอบในเครื่องเป็น checkpoint รุ่นเก่าจากสาย Custom CNN เดิม ไม่ใช่สิ่งที่ต้องใช้ในการตรวจระบบบน Vercel โดย `model/infer.py` รองรับการโหลด checkpoint เมื่อมีไฟล์พร้อม และหากไม่มีไฟล์หรือโหลดไม่ได้ ระบบจะ fallback ไป API แทน จึงไม่จำเป็นต้อง train โมเดลใหม่ตั้งแต่ต้นเพื่อใช้งานเดโม

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` and `OPENTYPHOON_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` and `api/recommend.js` as Serverless Functions and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
