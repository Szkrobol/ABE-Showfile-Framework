interface ABEDeletable {
    Delete(childIndex: number): void;
}

interface ABEIndexable {
    Index(): number;
}

export function DeleteObject(
    parent: any,
    child: any,
): void {

    const deletable = parent as ABEDeletable;
    const indexable = child as ABEIndexable;

    deletable.Delete(
        indexable.Index(),
    );
}