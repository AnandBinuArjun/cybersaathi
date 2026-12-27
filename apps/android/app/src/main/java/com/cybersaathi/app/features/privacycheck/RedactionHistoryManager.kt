package com.cybersaathi.app.features.privacycheck

/**
 * Undo/redo history stack for manual and automatic redaction regions.
 */
class RedactionHistoryManager(
    initial: List<SuggestedRedactionRegion> = emptyList()
) {
    private val undoStack = ArrayDeque<List<SuggestedRedactionRegion>>()
    private val redoStack = ArrayDeque<List<SuggestedRedactionRegion>>()

    var current: List<SuggestedRedactionRegion> = initial
        private set

    val canUndo: Boolean get() = undoStack.isNotEmpty()
    val canRedo: Boolean get() = redoStack.isNotEmpty()

    fun reset(regions: List<SuggestedRedactionRegion>) {
        undoStack.clear()
        redoStack.clear()
        current = regions
    }

    fun applyChange(next: List<SuggestedRedactionRegion>) {
        undoStack.addLast(current)
        redoStack.clear()
        current = next
    }

    fun undo(): List<SuggestedRedactionRegion> {
        if (undoStack.isEmpty()) return current
        redoStack.addLast(current)
        current = undoStack.removeLast()
        return current
    }

    fun redo(): List<SuggestedRedactionRegion> {
        if (redoStack.isEmpty()) return current
        undoStack.addLast(current)
        current = redoStack.removeLast()
        return current
    }
}
