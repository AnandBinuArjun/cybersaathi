package com.cybersaathi.app.features.privacycheck

import android.graphics.Bitmap
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.cybersaathi.app.domain.ocr.OcrBoundingBox
import kotlin.math.max
import kotlin.math.min

/**
 * Interactive canvas allowing users to draw manual opaque redaction rectangles over the screenshot
 * in addition to automatically detected PII boxes.
 */
@Composable
fun RedactionCanvas(
    bitmap: Bitmap,
    regions: List<SuggestedRedactionRegion>,
    coordWidth: Int,
    coordHeight: Int,
    onAddManualRegion: (OcrBoundingBox) -> Unit,
    modifier: Modifier = Modifier
) {
    var canvasSize by remember { mutableStateOf(IntSize.Zero) }
    var dragStart by remember { mutableStateOf<Offset?>(null) }
    var dragEnd by remember { mutableStateOf<Offset?>(null) }

    val refW = if (coordWidth > 0) coordWidth.toFloat() else bitmap.width.toFloat()
    val refH = if (coordHeight > 0) coordHeight.toFloat() else bitmap.height.toFloat()

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(280.dp)
            .clip(RoundedCornerShape(14.dp))
            .onSizeChanged { canvasSize = it }
    ) {
        Image(
            bitmap = bitmap.asImageBitmap(),
            contentDescription = "Screenshot redaction editor",
            contentScale = ContentScale.FillBounds,
            modifier = Modifier.fillMaxSize()
        )

        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .pointerInput(refW, refH, canvasSize) {
                    detectDragGestures(
                        onDragStart = { offset ->
                            dragStart = offset
                            dragEnd = offset
                        },
                        onDrag = { change, _ ->
                            change.consume()
                            dragEnd = change.position
                        },
                        onDragEnd = {
                            val s = dragStart
                            val e = dragEnd
                            if (s != null && e != null && canvasSize.width > 0 && canvasSize.height > 0) {
                                val sx = refW / canvasSize.width.toFloat()
                                val sy = refH / canvasSize.height.toFloat()
                                val left = min(s.x, e.x).coerceIn(0f, canvasSize.width.toFloat()) * sx
                                val top = min(s.y, e.y).coerceIn(0f, canvasSize.height.toFloat()) * sy
                                val right = max(s.x, e.x).coerceIn(0f, canvasSize.width.toFloat()) * sx
                                val bottom = max(s.y, e.y).coerceIn(0f, canvasSize.height.toFloat()) * sy
                                if ((right - left) > 10f && (bottom - top) > 10f) {
                                    onAddManualRegion(OcrBoundingBox(left, top, right, bottom))
                                }
                            }
                            dragStart = null
                            dragEnd = null
                        },
                        onDragCancel = {
                            dragStart = null
                            dragEnd = null
                        }
                    )
                }
        ) {
            val scaleX = if (refW > 0f) size.width / refW else 1f
            val scaleY = if (refH > 0f) size.height / refH else 1f

            regions.filter { it.selected }.forEach { r ->
                val l = r.box.left * scaleX
                val t = r.box.top * scaleY
                val w = ((r.box.right - r.box.left) * scaleX).coerceAtLeast(8f)
                val h = ((r.box.bottom - r.box.top) * scaleY).coerceAtLeast(8f)
                drawRect(
                    color = Color.Black,
                    topLeft = Offset(l, t),
                    size = Size(w, h)
                )
                drawRect(
                    color = Color(0xFF24EACB),
                    topLeft = Offset(l, t),
                    size = Size(w, h),
                    style = Stroke(width = 2f)
                )
            }

            val s = dragStart
            val e = dragEnd
            if (s != null && e != null) {
                drawRect(
                    color = Color.Black.copy(alpha = 0.75f),
                    topLeft = Offset(min(s.x, e.x), min(s.y, e.y)),
                    size = Size(kotlin.math.abs(e.x - s.x), kotlin.math.abs(e.y - s.y))
                )
                drawRect(
                    color = Color(0xFFFF8800),
                    topLeft = Offset(min(s.x, e.x), min(s.y, e.y)),
                    size = Size(kotlin.math.abs(e.x - s.x), kotlin.math.abs(e.y - s.y)),
                    style = Stroke(width = 3f)
                )
            }
        }
    }
}
