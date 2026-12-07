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

สำหรับการ deploy ขึ้น Vercel โปรเจกต์จึงออกแบบให้ **Pl@ntNet API เป็น fallback** โดยระบบจะพยายามเรียกใช้โมเดล `.pth` ใน Local ก่อน หากไม่สามารถหาไฟล์ โหลดโมเดล เรียก Python/PyTorch หรือประมวลผล local ได้ ระบบจึงค่อยส่งภาพไปวิเคราะห์ผ่าน Pl@ntNet API เพื่อให้เดโมทำงานต่อได้ ไฟล์ `.pth` จากเครื่องไม่จำเป็นต้องอัปขึ้น repository หรือ Vercel เพราะเป็นไฟล์ binary ขนาดใหญ่และโดยทั่วไปไม่นิยมเก็บไว้ใน source repository อีกทั้ง Node Function ไม่ได้เป็น runtime สำหรับ PyTorch โดยตรง หากต้องการใช้โมเดล local ในภายหลัง ผู้พัฒนาสามารถ export checkpoint จาก notebook แล้วกำหนด `PLANT_MODEL_PATH` เพิ่มเองได้ โดยไม่กระทบการทำงานของเดโม API หน้าเว็บยังคงใช้ flow เดียวกันและไม่แสดงรายละเอียดแหล่งที่มาของผลลัพธ์

## Model versions in `Train`

ผลการทดลองและผลการเทรนของโมเดลแต่ละเวอร์ชันเก็บไว้ในโฟลเดอร์ `Train` โดย notebook แต่ละไฟล์แสดงลำดับการเตรียม dataset, การออกแบบ architecture, การ train, การประเมินผล และการ export checkpoint `.pth`

เวอร์ชันล่าสุดในสายการพัฒนาคือ `Home_Made_Plant_disease_ScannerverFinal.ipynb` ซึ่งใช้ `CustomPlantCNNV3` ที่เพิ่ม Residual Block และ Squeeze-Excitation และใช้ MobileNetV2 ที่ผ่านการปรับปรุงเป็น baseline/teacher เพื่อสอนโมเดลของเราเพิ่มเติมด้วย Knowledge Distillation ระบบได้นำแนวทางและ architecture จาก notebook มาเชื่อมต่อกับ inference loader จริงใน `model/infer.py` แล้ว ส่วน API ทำหน้าที่เป็น fallback สำหรับเดโมและ deployment

ไฟล์ `.pth` เป็น artifact ที่ export จากขั้นตอน train ใน notebook และใช้สำหรับ Local inference โดย `model/infer.py` รองรับการโหลด checkpoint เมื่อมีไฟล์พร้อม หากไม่มีไฟล์หรือโหลดไม่ได้ ระบบจะ fallback ไป API แทน จึงไม่จำเป็นต้อง train โมเดลใหม่ตั้งแต่ต้นเพื่อใช้งานเดโม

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

### เหตุผลที่ต้องพัฒนาโมเดลใหม่

MobileNetV2 ทำหน้าที่เป็น baseline ที่ดีและมีคะแนนสูง แต่เป็นโมเดลสำเร็จรูปที่ไม่ได้ออกแบบมาเฉพาะกับขอบเขตข้อมูลและเป้าหมายของโครงการทั้งหมด การพัฒนาโมเดลใหม่ช่วยให้ทีมควบคุม architecture, จำนวนคลาส, ลำดับ label, augmentation และวิธี train ได้เอง รวมถึงสามารถปรับปรุงโมเดลต่อจากข้อมูลโรคพืชที่เรารวบรวมได้โดยไม่ต้องผูกกับโครงสร้างเดิมของ MobileNetV2

### ทำไมจึงยอมรับความคลาดเคลื่อนของโมเดล

ระบบนี้มีเป้าหมายเป็นเครื่องมือคัดกรองเบื้องต้นจากภาพ ไม่ใช่เครื่องมือยืนยันโรคแบบผู้เชี่ยวชาญ ภาพใบพืชอาจมีแสง มุมกล้อง ฉากหลัง ระยะถ่าย และอาการของโรคที่คล้ายกัน ทำให้โมเดลมีโอกาสทำนายคลาดเคลื่อนได้ การยอมรับความคลาดเคลื่อนจึงเป็นการเลือกความสมดุลระหว่างการใช้งานจริง ความเร็ว และการเข้าถึงง่าย โดยระบบจะแสดงผลเป็น “แนวโน้ม” และมี API fallback เพื่อให้เดโมยังทำงานต่อได้เมื่อ local model ไม่พร้อม

### เหตุผลที่เลือก `verFinal` และข้อได้เปรียบเหนือ MobileNetV2

เลือก `verFinal` เพราะเป็นรุ่นที่พัฒนา architecture ของทีมเองอย่างเป็นระบบ โดยใช้ MobileNetV2 เป็น teacher เฉพาะระหว่างการ train แล้วถ่ายทอดความรู้มายัง CustomPlantCNNV3 ด้วย Knowledge Distillation เมื่อใช้งานจริง ตัวโมเดล custom สามารถทำ inference ได้ด้วยตัวเอง ไม่จำเป็นต้องเรียก teacher ทุกครั้ง

ข้อได้เปรียบของ V3 เหนือ MobileNetV2 จึงอยู่ที่ความเหมาะสมกับโครงการและการควบคุมระบบ ไม่ใช่การอ้างว่าคะแนนดิบสูงกว่าเสมอไป:

- **ปรับให้ตรงกับข้อมูลของเราได้**: กำหนด class mapping, augmentation และโครงสร้าง feature ให้สอดคล้องกับชุดข้อมูลโรคพืชที่รวมไว้
- **Residual Block**: ช่วยให้ gradient ไหลผ่านเครือข่ายได้ดี ทำให้ train โมเดล custom ที่ลึกขึ้นได้เสถียรขึ้น
- **Squeeze-Excitation**: ให้โมเดลเรียนรู้น้ำหนักความสำคัญของ channel เพื่อเน้นสัญญาณสีและ texture ที่เกี่ยวข้องกับอาการบนใบ
- **Knowledge Distillation**: ใช้ความรู้จาก MobileNetV2 ที่ทำหน้าที่เป็น baseline/teacher มาช่วยให้โมเดลของทีมเรียนรู้ได้เร็วและมีทิศทาง
- **เป็นโมเดลที่ทีมควบคุมเอง**: สามารถแก้ architecture, train ต่อ, export และนำไปใช้กับอุปกรณ์หรือบริการอื่นได้โดยไม่ต้องพึ่ง MobileNetV2 ในขั้นตอน inference

## Vercel deployment

Import the repository into Vercel and add `PLANTNET_API_KEY` and `OPENTYPHOON_API_KEY` under Project Settings → Environment Variables. Vercel uses `api/analyze.js` and `api/recommend.js` as Serverless Functions and `dist` as the Vite build output.

## Important

Pl@ntNet disease identification supports a limited list of species and pathologies. Treat results as likely matches for a prototype, not a definitive diagnosis. The UI keeps the original structure and presents the returned disease candidates with confidence scores.
