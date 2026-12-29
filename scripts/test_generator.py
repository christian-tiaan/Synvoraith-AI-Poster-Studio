"""Smoke tests for the free Pillow poster generator."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
GENERATOR = ROOT / "scripts" / "generate_poster.py"
EXPECTED = {
    "portrait": (768, 960),
    "square": (900, 900),
    "landscape": (1200, 628),
    "story": (640, 1136),
}


class PosterGeneratorTests(unittest.TestCase):
    def test_all_supported_formats_export_valid_png_and_metadata(self):
        with tempfile.TemporaryDirectory() as tmp:
            for fmt, dimensions in EXPECTED.items():
                with self.subTest(format=fmt):
                    output = Path(tmp) / f"{fmt}.png"
                    subprocess.run(
                        [
                            sys.executable, str(GENERATOR),
                            "--prompt", "Organic agriculture and intelligent technology",
                            "--format", fmt,
                            "--headline", "GROW SMART\nBUILD BETTER",
                            "--support", "A practical visual message for modern businesses.",
                            "--output", str(output),
                        ],
                        check=True,
                        cwd=ROOT,
                        capture_output=True,
                        text=True,
                    )
                    self.assertTrue(output.is_file())
                    with Image.open(output) as image:
                        self.assertEqual(image.format, "PNG")
                        self.assertEqual(image.size, dimensions)
                    metadata_path = output.with_suffix(".json")
                    self.assertTrue(metadata_path.is_file())
                    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
                    self.assertEqual(metadata["format"], fmt)
                    self.assertEqual(metadata["prompt"], "Organic agriculture and intelligent technology")
                    self.assertIn("not a trained text-to-image model", metadata["generator"])



    def test_video_export_is_awaited_and_validated_before_preview(self):
        engine = (ROOT / "media-generation.js").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("const blob = await lib.export_to_video(result.frames[0], undefined, 16);", engine)
        self.assertIn("if (!(blob instanceof Blob) || blob.size === 0)", engine)
        self.assertIn('id="generatedAiVideo"', html)
        self.assertIn('id="downloadAiVideo"', html)
        self.assertIn("const blob = result.audios[0].toBlob();", engine)
        self.assertIn("if (!(blob instanceof Blob) || blob.size === 0)", engine)
        self.assertIn("The music encoder did not return a usable WAV file.", engine)
        self.assertIn('id="downloadAiAudio"', html)
        self.assertIn('src="media-generation.js?v=3"', html)


    def test_generated_image_is_added_as_an_independent_poster_layer(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        engine = (ROOT / "image-engine.js").read_text(encoding="utf-8")
        self.assertIn('id="imageLayerUpload"', html)
        self.assertIn('id="useAiImageAsPoster"', html)
        self.assertIn("Add to poster as image layer", html)
        self.assertIn('id="buildPosterFromAiImage"', html)
        self.assertIn("Prepare editable poster with this artwork", html)
        self.assertIn("buildPosterButton.addEventListener", engine)
        self.assertIn("if (!field || field.value.trim()) return;", engine)
        self.assertIn('field.dispatchEvent(new Event("input", { bubbles: true }))', engine)
        self.assertIn('field.dispatchEvent(new Event("change", { bubbles: true }))', engine)
        self.assertIn('byId("headline")', engine)
        self.assertIn('byId("imageLayerUpload")', engine)
        self.assertIn("Generated image added as a separate movable poster image layer.", engine)
        self.assertIn('type="module" src="image-engine.js?v=7"', html)
        self.assertIn("$('format').addEventListener('change',()=>{generated=false;draw();});", (ROOT / "app.js").read_text(encoding="utf-8"))

    def test_live_editor_references_all_supplied_templates_and_required_libraries(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        required_templates = [
            "AI-Powered Cybersecurity Infographic.png",
            "Build Your Own LLM Guide.png",
            "Edge AI_ Intelligence at the Edge.png",
            "Image Processing_ From Pixels to Insights.png",
            "Image Processing_ Turning Visual Data into Insights.png",
            "Offline Voice Translator Infographic.webp",
        ]
        for asset in required_templates:
            with self.subTest(asset=asset):
                self.assertTrue((ROOT / asset).is_file(), f"Missing template asset: {asset}")
                self.assertIn(asset, app)
        self.assertRegex(html, r'href="styles-20261220-41\.css(?:\?[^"]*)?"')
        self.assertTrue((ROOT / "styles-20261220-41.css").is_file())
        self.assertIn('src="app.js?', html)
        self.assertIn("tesseract.js", html)
        self.assertIn("Replace text", html)
        self.assertIn('id="textFitStatus"', html)
        self.assertIn("region.textOverflow=totalH>availableH+0.5", app)
        self.assertIn("Selected text", html)
        self.assertIn("more-tools", html)
        self.assertLess(html.index('id="scanStatus"'), html.index('class="detected-results"'))
        self.assertLess(html.index('class="detected-results"'), html.index('<details class="more-tools">'))
        self.assertIn('id="detectedSections"', html)
        self.assertIn("opencv.js", html)
        self.assertIn("Tesseract.recognize", app)
        self.assertIn("templateScanCompleted=true;\n  renderDetectedSections();\n  draw();", app)
        self.assertIn("Highlighted areas are now visible on the poster.", app)
        self.assertIn("detectedSections=(fallback.length?fallback:paragraphs)", app)
        self.assertIn("Object.keys(templateEditedImages).forEach(key=>delete templateEditedImages[key])", app)
        self.assertIn("canvas.style.cursor=hit?'pointer':'default'", app)
        self.assertIn("inpaintPosterSection", app)
        self.assertIn("canvas.addEventListener('pointerdown'", app)
        self.assertIn("$('export').addEventListener", app)

    def test_ocr_fallback_word_boxes_are_scaled_back_to_original_poster_coordinates(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("x:word.bbox.x0/ocrScale,y:word.bbox.y0/ocrScale", app)
        self.assertIn("w:(word.bbox.x1-word.bbox.x0)/ocrScale,h:(word.bbox.y1-word.bbox.y0)/ocrScale", app)
        self.assertIn("w:(line.bbox.x1-line.bbox.x0)/ocrScale,h:(line.bbox.y1-line.bbox.y0)/ocrScale", app)

    def test_canvas_has_keyboard_navigation_for_detected_sections(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('tabindex="0"', html)
        self.assertIn('aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Enter"', html)
        self.assertIn("canvas.addEventListener('keydown'", app)
        self.assertIn("activateDetectedSection(activeDetectedSection<0?0:activeDetectedSection)", app)


    def test_editor_is_poster_first_and_keeps_secondary_controls_collapsed(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "styles-20261220-41.css").read_text(encoding="utf-8")
        self.assertNotIn('<section class="intro"', html)
        self.assertNotIn('<nav class="site-links"', html)
        self.assertIn('<div class="direct-edit">', html)
        self.assertIn('<details class="more-tools">', html)
        self.assertIn('<summary>Text styling & advanced tools</summary>', html)
        self.assertIn('id="scanTemplate"', html)
        self.assertIn('id="export"', html)
        self.assertIn("poster-first interface", css)
        self.assertIn("@media (max-width:620px)", css)


    def test_direct_edit_pointer_text_input_and_clean_png_export_are_wired(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="poster"', html)
        self.assertIn('id="headline"', html)
        self.assertIn("canvas.addEventListener('pointerdown'", app)
        self.assertIn("activateDetectedSection(hit)", app)
        self.assertIn("document.querySelectorAll('input,textarea,select').forEach", app)
        self.assertIn("r.headline=$('headline').value", app)
        self.assertIn("templateEdit.regions.forEach(renderRegion)", app)
        self.assertIn("if(showGuides){", app)
        self.assertIn("$('export').addEventListener('click'", app)
        self.assertIn("draw(false)", app)
        self.assertIn("canvas.toDataURL('image/png')", app)

    def test_template_reset_clears_previous_editing_state(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("$('restoreOriginalPoster').addEventListener('click'", app)
        self.assertIn("delete templateEditedImages[key]", app)
        self.assertIn("templateEdit.regions=[]", app)
        self.assertIn("templateEdit.activeRegion=-1", app)


    def test_user_image_upload_and_palette_extraction_are_available(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="imageUpload" type="file" accept="image/png,image/jpeg,image/webp"', html)
        self.assertIn("templateImages.uploaded=img", app)
        self.assertIn("Tesseract.recognize(ocrCanvas,'eng'", app)
        self.assertIn("const ocrScale=Math.min(2,2400/Math.max(img.naturalWidth,img.naturalHeight))", app)
        self.assertIn("ocrCanvas.getContext('2d',{willReadFrequently:true}).drawImage", app)
        self.assertIn("word.bbox.x0/ocrScale", app)
        self.assertIn("templateImages.uploaded=img", app)
        self.assertIn("const key=$('template').value,img=templateImages[key]", app)
        self.assertIn("if(key==='custom')", app)
        self.assertIn("Scan poster & detect text", app)
        self.assertIn("dominant colours extracted", app)
        self.assertIn("const sampleScale=Math.min(1,256/Math.max(img.naturalWidth,img.naturalHeight))", app)
        self.assertIn("then scan for editable text blocks", app)
        self.assertIn("logos and pictures remain in the original artwork", app)

    def test_synvoraith_logo_is_used_as_browser_favicon(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        logo = "https://raw.githubusercontent.com/christian-tiaan/Synvoraith-AI-Labs/main/assets/synvoraith-symbol.png"
        self.assertIn('<link rel="icon" type="image/png" href="' + logo + '">', html)
        self.assertIn('<link rel="apple-touch-icon" href="' + logo + '">', html)

    def test_empty_ocr_scan_has_clear_recovery_guidance(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("let templateScanCompleted=false", app)
        self.assertIn("No readable text was found in this template.", app)
        self.assertIn("No readable text was detected. Try scanning again", app)
        self.assertIn("templateScanCompleted=true", app)
        self.assertIn("templateScanCompleted=false;renderDetectedSections()", app)

    def test_brand_background_uses_warm_accents_without_blue_tint(self):
        css = (ROOT / "styles-20261220-41.css").read_text(encoding="utf-8")
        self.assertIn("rgba(255,122,24,.09)", css)
        self.assertNotIn("rgba(22,61,120", css)


    def test_independent_image_layers_can_be_added_moved_resized_and_removed(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="imageLayerUpload"', html)
        self.assertIn('id="removeImageLayer"', html)
        self.assertIn("imageLayers.push({img,x:", app)
        self.assertIn("image\\/(png|jpeg|webp)", app)
        self.assertIn("imageLayerGesture={index:layerHit.index", app)
        self.assertIn("if(g.resize)", app)
        self.assertIn("const ratioX=(g.original.w+dx)/g.original.w", app)
        self.assertIn("angle=-(g.original.rotation||0)*Math.PI/180", app)
        self.assertIn("original:{x:l.x,y:l.y,w:l.w,h:l.h,rotation:Number(l.rotation)||0}", app)
        self.assertIn("$('imageLayerForward').addEventListener", app)
        self.assertIn("$('imageLayerBackward').addEventListener", app)
        self.assertIn("canvas.focus({preventScroll:true})", app)
        self.assertIn("Hold Shift for larger steps.", app)
        self.assertIn("event.key==='Delete'||event.key==='Backspace'", app)
        self.assertIn('id="imageLayerForward"', html)
        self.assertIn('id="imageLayerBackward"', html)
        self.assertIn("imageLayers.splice(activeImageLayer,1)", app)
        self.assertIn("imageLayers.forEach((layer,index)=>{if(layer.visible===false)return;const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,angle=(Number(layer.rotation)||0)*Math.PI/180;ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.scale(layer.flipX?-1:1,layer.flipY?-1:1);ctx.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1", app)
        self.assertIn("function renderImageLayers(showGuides=true)", app)
        self.assertIn("renderImageLayers(showGuides);", app)
        self.assertLess(app.index("templateEdit.regions.forEach(renderRegion);"), app.index("renderImageLayers(showGuides);"))
        self.assertIn("if($('template').value==='custom')return", app)


    def test_image_layers_can_be_selected_from_a_named_layer_list(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="imageLayerSelect"', html)
        self.assertIn("function renderImageLayerOptions()", app)
        self.assertIn("option.textContent=(index+1)+'. '+(layer.name||'Image layer '+(index+1))", app)
        self.assertIn("$('imageLayerSelect').addEventListener('change'", app)
        self.assertIn("activeImageLayer=index", app)
        self.assertIn("renderImageLayerOptions();", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_selected_image_layer_can_be_replaced_without_changing_its_geometry(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="replaceImageLayer"', html)
        self.assertIn("$('replaceImageLayer').addEventListener('click'", app)
        self.assertIn("replaceSelectedImageLayer=true", app)
        self.assertIn("if(event.isTrusted)replaceSelectedImageLayer=false", app)
        self.assertIn("layer.img=img;layer.name=file.name", app)
        self.assertIn("Selected image replaced. Its position and size were preserved.", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_image_layer_opacity_control_is_wired_and_exportable(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="imageLayerOpacity"', html)
        self.assertIn('id="imageLayerOpacityValue"', html)
        self.assertIn("$('imageLayerOpacity').addEventListener('input'", app)
        self.assertIn("layer.opacity=Math.max(0,Math.min(1,Number(event.target.value)/100))", app)
        self.assertIn("ctx.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1", app)
        self.assertIn('id="imageLayerRotation"', html)
        self.assertIn('id="flipImageLayerHorizontal"', html)
        self.assertIn('id="flipImageLayerVertical"', html)
        self.assertIn('id="centerImageLayer"', html)
        self.assertIn('id="fitImageLayer"', html)
        self.assertIn("layer.rotation=Number(event.target.value)||0", app)
        self.assertIn('id="resetImageLayerRotation"', html)
        self.assertIn("$('resetImageLayerRotation').addEventListener", app)
        self.assertIn("layer.rotation=0", app)
        self.assertIn("ctx.rotate(angle)", app)
        self.assertIn("ctx.scale(layer.flipX?-1:1,layer.flipY?-1:1)", app)
        self.assertIn("$('centerImageLayer').addEventListener", app)
        self.assertIn("flipX:false,flipY:false", app)
        self.assertIn("$('flipImageLayerHorizontal').addEventListener", app)
        self.assertIn("$('flipImageLayerVertical').addEventListener", app)
        self.assertIn("item.lx>=0&&item.lx<=item.layer.w", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_image_layers_can_be_renamed_from_the_editor(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="imageLayerName"', html)
        self.assertIn('id="renameImageLayer"', html)
        self.assertIn("$('renameImageLayer').addEventListener('click'", app)
        self.assertIn("layer.name=name", app)
        self.assertIn("$('imageLayerName').value=layer.name||''", app)
        self.assertIn("$('imageLayerName').value=file.name", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_image_layers_support_visibility_and_lock_controls(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="imageLayerVisible"', html)
        self.assertIn('id="imageLayerLocked"', html)
        self.assertIn("visible:true,locked:false", app)
        self.assertIn("layer.visible=event.target.checked", app)
        self.assertIn("layer.locked=event.target.checked", app)
        self.assertIn("if(layer.visible===false)return", app)
        self.assertIn("item.layer.visible!==false", app)
        self.assertIn("if(l.locked){draw();", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_selected_image_layer_can_be_duplicated_independently(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="duplicateImageLayer"', html)
        self.assertIn("$('duplicateImageLayer').addEventListener('click'", app)
        self.assertIn("const copy={...layer", app)
        self.assertIn("imageLayers.splice(activeImageLayer+1,0,copy)", app)
        self.assertIn("visible:true,locked:false", app)
        self.assertIn("Image layer duplicated. Move the copy independently.", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_locked_image_layers_block_keyboard_move_and_delete(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("if(layer.locked){$('imageLayerStatus').textContent='This image layer is locked. Unlock it before moving or deleting it.';return;}", app)
        self.assertIn("event.key==='Delete'||event.key==='Backspace'", app)
        self.assertRegex((ROOT / "index.html").read_text(encoding="utf-8"), r"app\.js\?v=\d{8}-\d+")



    def test_uploaded_image_palette_renders_clickable_colour_swatches(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="extractedPalette"', html)
        self.assertIn("const paletteHost=$('extractedPalette')", app)
        self.assertIn("chip.setAttribute('aria-label','Apply extracted colour '+hex)", app)
        self.assertIn("$('accent').value=hex;$('patchColor').value=hex", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_locked_image_layers_block_flip_and_reorder_actions(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("Unlock this image layer before flipping it.", app)
        self.assertIn("Unlock this image layer before changing its stacking order.", app)
        self.assertIn("if(imageLayers[activeImageLayer].locked)", app)
        self.assertRegex((ROOT / "index.html").read_text(encoding="utf-8"), r"app\.js\?v=\d{8}-\d+")


    def test_selected_visual_area_can_be_extracted_as_independent_image_layer(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="extractImageArea"', html)
        self.assertIn("$('extractImageArea').addEventListener('click'", app)
        self.assertIn("extractImageMode=true", app)
        self.assertIn("if(extractImageMode){templateEdit.start=p", app)
        self.assertIn("Component extraction cancelled.", app)
        self.assertIn("crop.getContext('2d').drawImage(source", app)
        self.assertIn("name:'Extracted component '+(imageLayers.length+1)", app)
        self.assertIn("Selected area extracted as an independent image layer.", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_uploaded_poster_images_are_supported_by_component_extraction(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("templateImages.uploaded=img", app)
        self.assertIn("!templateImages[$('template').value]", app)
        self.assertRegex((ROOT / "index.html").read_text(encoding="utf-8"), r"app\.js\?v=\d{8}-\d+")

    def test_designer_grade_prompt_builder_has_30_visual_grammar_styles(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="designStyle"', html)
        self.assertIn('id="buildDesignPrompt"', html)
        self.assertIn('id="designPrompt"', html)
        self.assertIn("const designStyleGenes=", app)
        self.assertIn("VERBATIM VISIBLE COPY", app)
        self.assertIn("Create a production-ready", app)
        self.assertIn("dark-brush-impact", app)
        self.assertIn("kinetic-action-type", app)
        self.assertIn("minimalStyles.includes(style)?'minimal'", app)
        self.assertIn("splitStyles.includes(style)?'split'", app)
        self.assertIn("using '+style+' visual direction", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_designer_prompt_can_be_copied_with_clipboard_fallback(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="copyDesignPrompt"', html)
        self.assertIn('disabled>Copy image-generation prompt</button>', html)
        self.assertIn("$('copyDesignPrompt').addEventListener('click',async()=>", app)
        self.assertIn("navigator.clipboard.writeText(prompt)", app)
        self.assertIn("document.execCommand('copy')", app)
        self.assertIn("The prompt is selected; press Ctrl+C to copy it.", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_selected_image_layer_can_export_transparent_png(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="exportImageLayer"', html)
        self.assertIn("$('exportImageLayer').addEventListener('click'", app)
        self.assertIn("output.toDataURL('image/png')", app)
        self.assertIn("out.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1", app)
        self.assertIn("out.rotate(angle)", app)
        self.assertIn("out.scale(layer.flipX?-1:1,layer.flipY?-1:1)", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_flat_background_removal_and_original_restore_are_available(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="removeFlatBackground"', html)
        self.assertIn('id="restoreLayerOriginal"', html)
        self.assertIn('id="backgroundTolerance"', html)
        self.assertIn("function removeFlatLayerBackground(layer,tolerance,seedPoint=null)", app)
        self.assertIn("const seeds=seedPoint?", app)
        self.assertIn("data[p+3]=0", app)
        self.assertIn("layer.backgroundRemovalOriginal=source", app)
        self.assertIn("Original image layer restored.", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_visual_region_suggestions_are_available_for_uploaded_posters(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="suggestVisualRegions"', html)
        self.assertIn('id="visualRegionSuggestions"', html)
        self.assertIn("function detectVisualRegionCandidates(source)", app)
        self.assertIn("function addVisualRegionLayer(source,rect,label)", app)
        self.assertIn("$('suggestVisualRegions').addEventListener('click'", app)
        self.assertIn("edge and contrast analysis", app)
        self.assertIn('Preview of suggested visual region', app)
        self.assertIn("preview.toDataURL('image/jpeg',.78)", app)
        self.assertIn('thumbnail.width=96;thumbnail.height=72', app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")




    def test_background_removal_can_sample_a_clicked_point_inside_an_image_layer(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="sampleBackground"', html)
        self.assertIn("let sampleBackgroundMode=false", app)
        self.assertIn("$('sampleBackground').addEventListener('click'", app)
        self.assertIn("removeFlatLayerBackground(l,tolerance,{x:sx,y:sy})", app)
        self.assertIn("const seeds=seedPoint?", app)
        self.assertIn("Click the background area inside the selected image", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_sampled_background_removal_softens_cut_edges_and_can_be_cancelled(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn("const featherLimit=limit*2.25", app)
        self.assertIn("const featherColors=[]", app)
        self.assertIn("for(const color of featherColors)", app)
        self.assertIn("if(dist>limit&&dist<featherLimit)", app)
        self.assertIn("data[p+3]=Math.round(data[p+3]*(dist-limit)/(featherLimit-limit))", app)
        self.assertIn("event.key==='Escape'&&sampleBackgroundMode", app)
        self.assertIn("Background sampling cancelled.", app)
        self.assertRegex((ROOT / "index.html").read_text(encoding="utf-8"), r"app\.js\?v=\d{8}-\d+")



    def test_clicking_detected_text_on_poster_selects_it_before_overlapping_image_layers(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        pointer = app[app.index("canvas.addEventListener('pointerdown'"):]
        detected_hit = "if(!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const hit=detectedSections.map"
        self.assertIn(detected_hit, pointer)
        self.assertLess(pointer.index(detected_hit), pointer.index("const layerHit="))
        self.assertIn("if(hit>=0){activateDetectedSection(hit);return;}", pointer)
        self.assertIn("Your changes appear on the poster as you type.", (ROOT / "index.html").read_text(encoding="utf-8"))

    def test_template_edit_and_colour_sampling_take_priority_over_image_layers(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        pointer = app[app.indexOf("canvas.addEventListener('pointerdown'") if False else app.index("canvas.addEventListener('pointerdown'"):]
        template_edit = "if(templateEdit.enabled){templateEdit.start=p;templateEdit.selecting=true;templateEdit.rect={x:p.x,y:p.y,w:1,h:1};canvas.setPointerCapture(e.pointerId);draw();return;}if(!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const hit=detectedSections.map"
        self.assertIn(template_edit, pointer)
        self.assertIn("if(templateEdit.pickColor){const x=Math.max(0,Math.min(canvas.width-1,Math.round(p.x)))", pointer)
        self.assertLess(pointer.index("if(templateEdit.enabled){"), pointer.index("const layerHit="))

    def test_transparent_image_layer_margins_can_be_trimmed_and_restored(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="trimTransparentLayer"', html)
        self.assertIn('id="restoreLayerTrim"', html)
        self.assertIn("function trimTransparentImageLayer(layer)", app)
        self.assertIn("pixels[(y*w+x)*4+3]>8", app)
        self.assertIn("layer.trimOriginal={img:layer.img,x:layer.x,y:layer.y,w:layer.w,h:layer.h}", app)
        self.assertIn("layer.x+=dx*Math.cos(angle)-dy*Math.sin(angle)", app)
        self.assertIn("layer.w*=cropW/w;layer.h*=cropH/h", app)
        self.assertIn("$('restoreLayerTrim').addEventListener", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_freeform_lasso_extraction_creates_transparent_image_layer(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="lassoExtractArea"', html)
        self.assertIn('id="undoLassoPoint"', html)
        self.assertIn("undoLassoPoint').addEventListener", app)
        self.assertIn("lassoPoints.pop()", app)
        self.assertIn("event.key==='Backspace'", app)
        self.assertIn("let lassoExtractMode=false", app)
        self.assertIn("let lassoPoints=[]", app)
        self.assertIn("lassoExtractMode&&templateEdit.selecting", app)
        self.assertIn("cropCtx.quadraticCurveTo", app)
        self.assertIn("const next=lassoPoints[(index+1)%lassoPoints.length]", app)
        self.assertIn("cropCtx.clip()", app)
        self.assertIn("cropCtx.drawImage(source,-left,-top)", app)
        self.assertIn("Freeform lasso extracted as a transparent image layer.", app)
        self.assertIn("event.key==='Escape'&&lassoExtractMode", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_lasso_keyboard_undo_does_not_delete_selected_image_layer(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("if(lassoExtractMode&&(event.key==='Backspace'||event.key==='Delete')){event.preventDefault();return;}", app)
        self.assertIn("document.addEventListener('keydown',event=>{if(event.key==='Escape'&&edgeRepairMode)", app)
        self.assertIn("if(lassoExtractMode&&(event.key==='Backspace'||event.key==='Delete'))", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_assisted_foreground_separation_uses_subject_and_background_colour_strokes(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="markForeground"', html)
        self.assertIn('id="markBackground"', html)
        self.assertIn('id="applyForegroundAssist"', html)
        self.assertIn('id="applyGrabCutAssist"', html)
        self.assertIn('id="grabCutAsNewLayer"', html)
        self.assertIn("keepOriginal=$('grabCutAsNewLayer')?.checked!==false", app)
        self.assertIn("imageLayers.splice(sourceIndex+1,0,cutout)", app)
        self.assertIn("layer.visible=false;imageLayers.splice(sourceIndex+1,0,cutout)", app)
        self.assertIn("The original image remains unchanged beneath it.", app)
        self.assertIn("if(layer?.generatedGrabCut)", app)
        self.assertIn("Generated GrabCut cutout removed; the original image is visible and selected again.", app)
        self.assertIn("imageLayers[sourceIndex].visible=true", app)
        self.assertIn("$('imageLayerVisible').checked=true", app)
        self.assertIn("if(!layer.foregroundAssistOriginal)layer.foregroundAssistOriginal=source", app)
        self.assertIn("async function applyGrabCutAssist()", app)
        self.assertIn("cv.grabCut(rgb,mask,rect,bgdModel,fgdModel,2,cv.GC_INIT_WITH_RECT)", app)
        self.assertIn("cv.grabCut(rgb,mask,new cv.Rect(),bgdModel,fgdModel,3,cv.GC_INIT_WITH_MASK)", app)
        self.assertIn("cv.GC_FGD", app)
        self.assertIn("cv.GC_BGD", app)
        self.assertIn("const softness=Math.max(0,Math.min(100,Number($('foregroundEdgeSoftness').value)||0))", app)
        self.assertIn("cv.GaussianBlur(binary,softMask,new cv.Size(kernel,kernel),0,0,cv.BORDER_DEFAULT)", app)
        self.assertIn("frame.data[i*4+3]*softMask.data[i]/255", app)
        self.assertIn('id="clearForegroundAssist"', html)
        self.assertIn('id="undoForegroundMark"', html)
        self.assertIn('id="foregroundSpatialWeight"', html)
        self.assertIn('id="foregroundEdgeSoftness"', html)
        self.assertIn('id="foregroundFragmentThreshold"', html)
        self.assertIn("function removeSmallAlphaFragments(data,width,height,minPixels)", app)
        self.assertIn("const cleanup=removeSmallAlphaFragments(data,sw,sh,minFragmentPixels)", app)
        self.assertIn("fragmentRate=Math.max(0,Number($('foregroundFragmentThreshold').value)||0)", app)
        self.assertIn("foregroundFragmentThresholdValue", app)
        self.assertIn("if(tail<minPixels)", app)
        self.assertIn("edgeSoftness=Math.max(0,Math.min(100,Number($('foregroundEdgeSoftness').value)||0))", app)
        self.assertIn("feather=colourRange*(.25+edgeSoftness/100*1.75)", app)
        self.assertIn("foregroundEdgeSoftnessValue", app)
        self.assertIn("mark.sx", app)
        self.assertIn("spatialScale=spatialWeight*spatialWeight", app)
        self.assertIn("foregroundSpatialWeightValue", app)
        self.assertIn("undoForegroundMark", app)
        self.assertIn("sample mark removed", app)
        self.assertIn('id="undoForegroundAssist"', html)
        self.assertIn("function addForegroundAssistMark(point)", app)
        self.assertIn("function applyForegroundAssist()", app)
        self.assertIn("foregroundAssistMarks.push({kind:foregroundAssistMode", app)
        self.assertIn("Math.sqrt(bd)-Math.sqrt(fd)", app)
        self.assertIn("layer.foregroundAssistOriginal=source", app)
        self.assertIn("Assisted cutout undone", app)
        self.assertIn("Paint short strokes over the subject", app)
        self.assertIn("Paint short strokes over the background", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")


    def test_selected_image_layer_has_recoverable_local_restore_and_erase_brushes(self):
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        for control in ("edgeRepairRestore", "edgeRepairErase", "edgeRepairStop", "undoEdgeRepair", "edgeRepairBrushSize"):
            self.assertIn('id="'+control+'"', html)
        self.assertIn("function edgeRepairLocalPoint(p,layer)", app)
        self.assertIn("function paintEdgeRepair(layer,from,to)", app)
        self.assertIn("layer.edgeRepairOriginal=backup", app)
        self.assertIn("c.globalCompositeOperation='destination-out'", app)
        self.assertIn("c.drawImage(layer.edgeRepairOriginal,0,0)", app)
        self.assertIn("edgeRepairDrawing", app)
        self.assertIn("event.key==='Escape'&&edgeRepairMode", app)
        self.assertIn("canvas.addEventListener('pointercancel'", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_webgpu_video_and_music_engines_are_wired(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        engine = (ROOT / "media-generation.js").read_text(encoding="utf-8")
        self.assertIn('id="video-engine"', html)
        self.assertIn('id="audio-engine"', html)
        self.assertIn('id="generateAiVideo"', html)
        self.assertIn('id="videoCamera"', html)
        self.assertIn('id="generateAiAudio"', html)
        self.assertIn('id="audioGenre"', html)
        self.assertIn('id="audioBpm"', html)
        self.assertIn('id="generatedAiVideo"', html)
        self.assertIn('id="generatedAiAudio"', html)
        self.assertIn('id="downloadAiVideo"', html)
        self.assertIn('id="downloadAiAudio"', html)
        self.assertIn("Wan-AI/Wan2.1-T2V-1.3B-Diffusers", engine)
        self.assertIn("ACE-Music/acestep-v15-xl-turbo-diffusers", engine)
        self.assertIn("export_to_video", engine)
        self.assertIn("audio_duration", engine)
        self.assertIn("bpm:", engine)
        self.assertIn("Camera movement:", engine)
        self.assertIn("synvoraithMediaRuntime", engine)
        self.assertIn("new AbortController()", engine)
        self.assertIn("signal: videoController?.signal", engine)
        self.assertIn("signal: audioController?.signal", engine)

    def test_webgpu_image_engine_is_available_without_paid_api(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        engine = (ROOT / "image-engine.js").read_text(encoding="utf-8")
        css = (ROOT / "styles-media-studio.css").read_text(encoding="utf-8")
        self.assertIn('id="image-engine"', html)
        self.assertIn('id="imageStyle"', html)
        self.assertIn('id="generateAiImage"', html)
        self.assertIn('id="stopAiImage"', html)
        self.assertIn('id="releaseAiModel"', html)
        self.assertIn('id="generatedAiImage"', html)
        self.assertIn('id="useAiImageAsPoster"', html)
        self.assertIn('dispatchEvent(new Event("change"', engine)
        self.assertIn('type="module" src="image-engine.js?v=7"', html)
        self.assertIn('posterFormat.value = aspectInput.value', engine)
        self.assertIn('width and height to be multiples of 32', engine)
        self.assertIn('landscape: [1024, 544]', engine)
        self.assertIn('story: [640, 1152]', engine)
        self.assertIn('Landscape · 1.88:1 · 1024 × 544', html)
        self.assertIn('Story · 9:16 · 640 × 1152', html)
        self.assertIn('posterFormat.dispatchEvent(new Event("change", { bubbles: true }))', engine)
        self.assertIn('https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2', engine)
        self.assertIn('prism-ml/bonsai-image-ternary-4B-mlx-2bit', engine)
        self.assertIn('DiffusionPipeline.checkAvailability', engine)
        self.assertIn('enable_model_cpu_offload', engine)
        self.assertIn('new AbortController()', engine)
        self.assertIn('await result.images[0].toBlob()', engine)
        self.assertNotIn('POLLINATIONS_API_KEY', engine)
        self.assertIn('.image-engine-panel', css)

    def test_media_studio_rebrand_and_module_navigation_are_wired(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        media_js = (ROOT / "media-studio.js").read_text(encoding="utf-8")
        media_css = (ROOT / "styles-media-studio.css").read_text(encoding="utf-8")
        self.assertIn("<title>Synvoraith AI Media Studio</title>", html)
        self.assertIn('id="studio-title"', html)
        self.assertIn('id="media-tools"', html)
        self.assertIn('id="openImagePromptLab"', html)
        self.assertIn('id="image-generation"', html)
        self.assertIn('id="workspace"', html)
        self.assertIn("AI VIDEO GENERATION", html)
        self.assertIn("AI MUSIC GENERATION", html)
        self.assertIn("Wan 2.1", html)
        self.assertIn("ACE-Step 1.5", html)
        self.assertIn('src="media-studio.js?v=3"', html)
        self.assertIn('href="styles-media-studio.css?v=2"', html)
        self.assertIn('type="module" src="image-engine.js?v=7"', html)
        self.assertIn('type="module" src="media-generation.js?v=3"', html)
        self.assertIn("imagePanel.scrollIntoView", media_js)
        self.assertIn("scrollIntoView", media_js)
        self.assertIn(".studio-hero", media_css)
        self.assertIn(".media-tools", media_css)

    def test_poster_visual_concept_can_be_sent_to_ai_image_generation(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        app = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="sendVisualToImage"', html)
        self.assertIn("$('sendVisualToImage').addEventListener('click'", app)
        self.assertIn("Visual concept:", app)
        self.assertIn("Do not render any text, letters, numbers, logos", app)
        self.assertIn("promptField.value=visualPrompt", app)
        self.assertIn("panel?.scrollIntoView", app)
        self.assertIn("$('sendVisualToImage').disabled=false", app)
        self.assertRegex(html, r"app\.js\?v=\d{8}-\d+")

    def test_media_engines_keep_gpu_owner_until_disposal_finishes(self):
        image = (ROOT / "image-engine.js").read_text(encoding="utf-8")
        media = (ROOT / "media-generation.js").read_text(encoding="utf-8")
        for source, owner, pipeline in [
            (image, "image", "pipeline"),
            (media, "video", "videoPipeline"),
            (media, "audio", "audioPipeline"),
        ]:
            with self.subTest(owner=owner):
                start = source.index("async function releaseModel()" if owner == "image" else f"async function release{owner.title()}Pipeline()")
                end = source.index("\n  }", start) + 4
                release = source[start:end]
                self.assertIn("await current.dispose();", release)
                clear = f'window.synvoraithMediaRuntime?.clear("{owner}");'
                self.assertIn(clear, release)
                self.assertLess(release.index("await current.dispose();"), release.rindex(clear))
                self.assertIn(f"{pipeline} = null;", release)
        self.assertIn("if (videoReleasePromise) return videoReleasePromise;", media)
        self.assertIn("if (audioReleasePromise) return audioReleasePromise;", media)
        self.assertIn("if (modelReleasePromise) return modelReleasePromise;", image)

    def test_media_runtime_serializes_gpu_model_claims(self):
        runtime = (ROOT / "media-runtime.js").read_text(encoding="utf-8")
        self.assertIn("claimQueue: Promise.resolve()", runtime)
        self.assertIn("const result = this.claimQueue.then(claim, claim)", runtime)
        self.assertIn("this.claimQueue = result.catch(() => {})", runtime)
        self.assertIn("const released = await release()", runtime)
        self.assertIn("if (released === false)", runtime)

if __name__ == "__main__":
    unittest.main(verbosity=2)
