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

## เปรียบเทียบผลการ train แต่ละเวอร์ชัน

ตารางนี้สรุปจากผลลัพธ์ที่ถูกบันทึกไว้ใน output ของ notebook เท่านั้น เพื่อให้ตัวเลขตรวจสอบย้อนกลับได้และไม่ใส่ค่าที่ไม่มีหลักฐาน

| เวอร์ชัน | โมเดลหลัก | แนวทาง | ข้อมูล/คลาส | ผลที่บันทึกได้ | คำอธิบาย |
| --- | --- | --- | --- | ---: | --- |
| v1.5 | MobileNetV2 ที่ปรับหัวจำแนก | Transfer learning / baseline ที่ปรับปรุง | 43,169 ภาพ / 37 คลาส | Val Acc **95.56%** | ใช้โมเดล pretrained เป็นจุดอ้างอิงที่แข็งแรงและเรียนรู้ได้เร็ว |
| Custom CNN V2 | CNN ที่สร้างเอง | Train from scratch, augmentation, AdamW และ Cosine Annealing | Dataset รวม / จำนวนคลาสตาม checkpoint | **ไม่มีค่า final ใน output ที่ commit ไว้** | เป็นการทดลองเพิ่มความเป็นโมเดลของทีมเอง แต่ควรประเมินซ้ำหากต้องการตัวเลขสำหรับอ้างอิง |
| verFinal | CustomPlantCNNV3 | Residual Block + Squeeze-Excitation + Knowledge Distillation จาก MobileNetV2 | 43,169 ภาพ / 37 คลาส | Best Val Acc **93.49%** | โมเดล custom รุ่นล่าสุด เน้นลดการพึ่งพาโมเดลสำเร็จรูปและให้ teacher ช่วยถ่ายทอดความรู้ |

### กราฟ Validation Accuracy

กราฟนี้แสดงเฉพาะเวอร์ชันที่มีค่า final บันทึกไว้ใน notebook ไม่รวม Custom CNN V2 เพราะไม่มีตัวเลขสรุปสุดท้ายที่ตรวจสอบได้

```mermaid
xychart-beta
    title "Recorded Validation Accuracy"
    x-axis ["v1.5 MobileNetV2", "verFinal CNN V3"]
    y-axis "Accuracy (%)" 0 --> 100
    bar [95.56, 93.49]
```

### อ่านผลอย่างไร

- **v1.5** มี Validation Accuracy สูงกว่าในผลที่บันทึกไว้ เพราะใช้ MobileNetV2 ที่มีความรู้จาก pretraining อยู่แล้ว จึงเหมาะเป็น baseline/teacher
- **verFinal** ได้ 93.49% ซึ่งต่ำกว่า baseline เล็กน้อย แต่เป็น Custom CNN ที่ออกแบบเอง และใช้ Knowledge Distillation เพื่อเรียนรู้จาก MobileNetV2
- ตัวเลขข้างต้นเป็นผลบน validation set ของ notebook ไม่ใช่การรับประกันความแม่นยำกับภาพจากผู้ใช้จริง และไม่ควรเปรียบเทียบข้ามเวอร์ชันโดยไม่ควบคุม dataset, class order และวิธีแบ่งข้อมูลให้เหมือนกัน
- ใน `verFinal` มีการตรวจ teacher ก่อน train และพบค่า accuracy หลังจัดลำดับคลาสที่ 58.23% จึงควรระวังเรื่องลำดับชื่อคลาสเมื่อ export checkpoint หรือทำ inference รอบใหม่

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` and `OPENTYPHOON_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` and `api/recommend.js` as Serverless Functions and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
