# ADR 004 — Un Document, un Emplacement

Un Document est rangé à un seul endroit : la racine « Mes documents » ou un seul Folder (`Document.folderId`, null = racine). Pour l'avoir dans deux Folders, l'utilisateur fait une Copie : un nouveau Document avec ses propres octets (CopyObject côté MinIO), sans Favori ni Alertes. Cette règle remplace le lien M2M `DocumentFolder` posé au départ (ADR 003) : l'utilisateur voyait le même Document à la racine et dans un dossier, et lisait ça comme un doublon. Des raccourcis façon tags ou alias ont été écartés : ils gardent cette ambiguïté. La Copie coûte de la place de stockage, mais chaque papier vit sa vie, comme dans un explorateur de fichiers.

Conséquence sur l'ADR 003 : supprimer un Folder envoie en Corbeille tous les Documents de son sous-arbre (il n'y a plus de Document « partagé » à épargner). Un Document en Corbeille dont le Folder a disparu revient à la racine s'il est restauré (`onDelete: SetNull`).
