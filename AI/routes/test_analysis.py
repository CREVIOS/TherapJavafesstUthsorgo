import base64
import io
import logging
import re
import tempfile
from typing import List, Optional, Dict, Any

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
import requests
from pdf2image import convert_from_bytes
from PIL import Image


def build_test_analysis_router(gemini_client) -> APIRouter:
    router = APIRouter(prefix="/test-analysis", tags=["test-analysis"])
    logger = logging.getLogger(__name__)

    def _parse_json_safely(text: Optional[str]) -> Dict[str, Any]:
        if not text:
            return {}
        s = text.strip()
        try:
            m = re.search(r"```(?:json)?\s*([\s\S]*?)```", s, re.IGNORECASE)
            if m:
                return __import__("json").loads(m.group(1).strip())
        except Exception:
            pass
        try:
            return __import__("json").loads(s)
        except Exception:
            pass
        try:
            start = s.find('{'); end = s.rfind('}')
            if start != -1 and end != -1 and end > start:
                return __import__("json").loads(s[start:end+1])
        except Exception:
            pass
        return {}

    def _convert_pdf_to_images(pdf_bytes: bytes) -> List[bytes]:
        """Convert PDF bytes to list of PNG image bytes."""
        try:
            # Convert PDF to images
            images = convert_from_bytes(pdf_bytes, dpi=200, fmt='PNG')

            image_bytes_list = []
            for img in images:
                # Convert PIL Image to bytes
                img_buffer = io.BytesIO()
                img.save(img_buffer, format='PNG')
                image_bytes_list.append(img_buffer.getvalue())

            return image_bytes_list
        except Exception as e:
            logger.error(f"Error converting PDF to images: {e}")
            raise HTTPException(status_code=400, detail="Failed to convert PDF to images")

    def _resize_image_if_needed(image_bytes: bytes, max_size: int = 20 * 1024 * 1024) -> bytes:
        """Resize image if it's too large for Gemini API."""
        if len(image_bytes) <= max_size:
            return image_bytes

        try:
            # Open image and resize
            img = Image.open(io.BytesIO(image_bytes))

            # Calculate new size maintaining aspect ratio
            ratio = (max_size / len(image_bytes)) ** 0.5
            new_width = int(img.width * ratio)
            new_height = int(img.height * ratio)

            resized_img = img.resize((new_width, new_height), Image.Resampling.LANCZOS)

            # Convert back to bytes
            img_buffer = io.BytesIO()
            resized_img.save(img_buffer, format='PNG', optimize=True)
            return img_buffer.getvalue()
        except Exception as e:
            logger.error(f"Error resizing image: {e}")
            return image_bytes  # Return original if resize fails

    @router.post("/analyze")
    async def analyze_test_result(
        file: Optional[UploadFile] = File(default=None),
        test_category: str = Form(default=""),
        patient_context: str = Form(default=""),
        file_url: str = Form(default="")
    ):
        """
        Analyze test result files (PDF or images) and extract medical information.
        Returns structured analysis including findings, abnormal values, and recommendations.
        """
        if gemini_client is None:
            raise HTTPException(status_code=500, detail="Gemini client not configured")

        content: bytes
        file_type: str = ""
        filename: str = ""

        # Prefer downloading from signed URL if provided
        if file_url and file_url.strip():
            try:
                logger.info("Downloading test report via signed URL for AI analysis")
                r = requests.get(file_url, timeout=60)
                if r.status_code != 200:
                    raise HTTPException(status_code=400, detail=f"Failed to download file: {r.status_code}")
                content = r.content
                file_type = r.headers.get("Content-Type", "application/octet-stream")
                # Best-effort filename from URL
                filename = file_url.split("/")[-1].split("?")[0]
            except HTTPException:
                raise
            except Exception as e:
                logger.error(f"Download error: {e}")
                raise HTTPException(status_code=400, detail="Could not download file from URL")
        else:
            if not file:
                raise HTTPException(status_code=400, detail="File is required")
            # Read file content
            content = await file.read()
            if len(content) == 0:
                raise HTTPException(status_code=400, detail="File is empty")
            file_type = file.content_type or ""
            filename = file.filename or ""

        # Check file size (max 50MB)
        if len(content) > 50 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="File too large (max 50MB)")

        logger.info(f"Analyzing test result: name={filename}, type={file_type}, size={len(content)}")

        image_parts = []

        try:
            if file_type == "application/pdf" or filename.lower().endswith('.pdf'):
                # Convert PDF to images
                logger.info("Converting PDF to images")
                image_bytes_list = _convert_pdf_to_images(content)

                for i, img_bytes in enumerate(image_bytes_list):
                    # Resize if needed
                    img_bytes = _resize_image_if_needed(img_bytes)
                    encoded = base64.b64encode(img_bytes).decode("utf-8")
                    image_parts.append({
                        "inline_data": {"mime_type": "image/png", "data": encoded}
                    })
                    logger.info(f"Added PDF page {i+1} as image")

            elif file_type.startswith("image/") or any(filename.lower().endswith(ext) for ext in ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']):
                # Handle image files
                logger.info("Processing image file")
                img_bytes = _resize_image_if_needed(content)
                encoded = base64.b64encode(img_bytes).decode("utf-8")
                mime_type = file_type if file_type.startswith("image/") else "image/jpeg"
                image_parts.append({
                    "inline_data": {"mime_type": mime_type, "data": encoded}
                })

            else:
                raise HTTPException(status_code=400, detail="Unsupported file type. Please upload PDF or image files.")

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error processing file: {e}")
            raise HTTPException(status_code=500, detail="Error processing file")

        if not image_parts:
            raise HTTPException(status_code=400, detail="No images could be extracted from the file")

        # Build context for analysis
        context_parts = []
        if test_category:
            context_parts.append(f"Test Category: {test_category}")
        if patient_context:
            context_parts.append(f"Patient Context: {patient_context}")

        context_text = "\n".join(context_parts) if context_parts else ""

        # System instruction for medical test analysis
        system_instruction = (
            "You are an expert clinical pathologist. Analyze medical lab reports and imaging-derived test tables. "
            "Extract structured data and provide clinically useful insights. Be precise and avoid hallucinations. "
            "Return ONLY raw JSON, no markdown or code fences. "
            "Schema: {"
            "\"test_name\": string, "
            "\"test_date\": string|null, "
            "\"patient_info\": {\"name\": string|null, \"age\": string|null, \"gender\": string|null}, "
            "\"test_results\": [{\"parameter\": string, \"value\": string, \"unit\": string|null, \"reference_range\": string|null, \"status\": \"normal\"|\"high\"|\"low\"|\"critical\"|\"unknown\"}], "
            "\"abnormal_findings\": [string], "
            "\"summary\": string, "
            "\"recommendations\": [string], "
            "\"requires_attention\": boolean"
            "}. If a field is unknown, use null or an empty array."
        )

        # Analysis prompt
        analysis_prompt = (
            "Analyze this medical test report (screenshots/pages may follow). "
            "Tasks: (1) Identify the test name and date. (2) Extract each parameter with value and unit. "
            "(3) Include the textual reference range when present. (4) Classify each parameter status using the report's ranges. "
            "(5) List abnormal_findings as short bullet phrases. (6) Provide a concise patient-friendly summary and recommendations."
        )

        if context_text:
            analysis_prompt += f"\n\nAdditional Context:\n{context_text}"

        # Prepare input for Gemini
        gemini_input = [
            {"text": system_instruction}
        ] + image_parts + [
            {"text": analysis_prompt}
        ]

        try:
            # Call Gemini API
            logger.info("Sending request to Gemini for test analysis")
            response = gemini_client.generate_content(gemini_input)
            raw_response = response.text or "{}"

            logger.info(f"Gemini response length: {len(raw_response)}")
            logger.debug(f"Gemini response preview: {raw_response[:500]}")

        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            raise HTTPException(status_code=500, detail="AI analysis failed")

        # Parse the JSON response
        analysis_data = _parse_json_safely(raw_response)

        if not analysis_data:
            # Fallback if JSON parsing fails
            analysis_data = {
                "test_name": "Unknown Test",
                "test_date": None,
                "patient_info": {"name": None, "age": None, "gender": None},
                "test_results": [],
                "abnormal_findings": [],
                "summary": raw_response[:1000] if raw_response else "Analysis failed",
                "recommendations": [],
                "requires_attention": False
            }

        # Ensure all required fields exist with defaults
        result = {
            "test_name": analysis_data.get("test_name", "Unknown Test"),
            "test_date": analysis_data.get("test_date"),
            "patient_info": analysis_data.get("patient_info", {}),
            "test_results": analysis_data.get("test_results", []),
            "abnormal_findings": analysis_data.get("abnormal_findings", []),
            "summary": analysis_data.get("summary", ""),
            "recommendations": analysis_data.get("recommendations", []),
            "requires_attention": analysis_data.get("requires_attention", False),
            "processed_pages": len(image_parts)
        }

        logger.info(f"Analysis completed successfully. Found {len(result['test_results'])} test parameters")

        return result

    return router