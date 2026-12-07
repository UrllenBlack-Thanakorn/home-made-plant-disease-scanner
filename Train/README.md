# Training notebooks

โฟลเดอร์นี้เก็บขั้นตอนการสร้างโมเดลสำหรับระบบสแกนโรคพืช ตั้งแต่เตรียมข้อมูลจนถึงทดสอบกับภาพจริง

- `Home_Made_Plant_disease_Scannerv1.5.ipynb` รวมการรวมหลาย dataset, เตรียมภาพ, ทดลอง MobileNetV2 และ Custom CNN รวมถึง export น้ำหนักเป็น `.pth`
- `Home_Made_Plant_disease_Scanner_Custom_CNN_V2.ipynb` ปรับปรุงการ train ด้วย dataset หลายแหล่ง, augmentation, stratified split, AdamW และการประเมินด้วย confusion matrix/classification report
- `Home_Made_Plant_disease_ScannerverFinal.ipynb` เป็นแนวทาง Custom CNN V3 ที่ใช้ Residual block, Squeeze-Excitation และ Knowledge Distillation จาก MobileNetV2

ไฟล์ `custom_homemade_model v1.pth` ที่ใช้อยู่เป็น checkpoint แบบ `state_dict` ของ Custom CNN รุ่นเดิม ไม่ได้เก็บ class definition ไว้ในไฟล์ ดังนั้น `model/infer.py` จึงสร้าง architecture ให้ตรงกับ notebook ก่อนโหลดน้ำหนักเพื่อทำ inference ส่วนลำดับชื่อคลาสควรกำหนดผ่าน `PLANT_MODEL_LABELS` ให้ตรงกับลำดับ dataset ตอน train

Notebook ใช้สำหรับงาน train/evaluation ส่วนระบบหน้าเว็บจะเรียกโมเดลที่ export แล้วผ่าน `api/analyze.js` และ fallback ไป Pl@ntNet API หาก local inference ใช้งานไม่ได้
